package com.soundsticker.plugin

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.util.Log
import android.webkit.MimeTypeMap
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.ChannelMixingAudioProcessor
import androidx.media3.common.audio.ChannelMixingMatrix
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import androidx.media3.transformer.VideoEncoderSettings
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.File
import java.io.RandomAccessFile

/**
 * Native media engine for SoundSticker.
 * Import: pickVideo, inspectSample.  Media: probe, exportSticker, cancelExport.
 * Storage: persistFile, deleteFile, clearTemp, storageInfo, saveToGallery.
 * WhatsApp: getWhatsAppStatus, openWhatsApp, shareFile, shareFiles.
 * Error codes: CANCELLED, UNSUPPORTED, NO_SPACE, ENCODE_FAILED, IO_FAILED, PERMISSION_DENIED, NOT_INSTALLED.
 */
@CapacitorPlugin(
    name = "SoundStickerNative",
    permissions = [Permission(strings = [Manifest.permission.WRITE_EXTERNAL_STORAGE], alias = "storage")]
)
class SoundStickerPlugin : Plugin() {
    private val tag = "SoundSticker"
    private val main = Handler(Looper.getMainLooper())
    private var transformer: Transformer? = null
    private var pendingExport: PluginCall? = null
    private var poller: Runnable? = null
    private var activeOutput: File? = null

    private fun safeChild(folder: String, name: String): File {
        require(folder in setOf("temp", "exports", "stickers", "thumbnails", "sources")) { "Invalid storage folder" }
        val base = dir(folder)
        val target = File(base, name).canonicalFile
        val basePath = base.canonicalPath + File.separator
        require(target.canonicalPath.startsWith(basePath)) { "Invalid storage path" }
        return target
    }

    private val root get() = File(context.filesDir, "SoundSticker").apply { mkdirs() }
    private fun dir(n: String) = File(root, n).apply { mkdirs() }

    // ------------------------------------------------------------ import
    @PluginMethod
    fun pickVideo(call: PluginCall) {
        val i = if (Build.VERSION.SDK_INT >= 33) Intent(MediaStore.ACTION_PICK_IMAGES).apply { type = "video/*" }
        else Intent(Intent.ACTION_GET_CONTENT).apply { type = "video/*"; addCategory(Intent.CATEGORY_OPENABLE) }
        startActivityForResult(call, i, "onVideoPicked")
    }

    @ActivityCallback
    private fun onVideoPicked(call: PluginCall?, r: ActivityResult) {
        if (call == null) return
        val uri = r.data?.data
        if (r.resultCode != Activity.RESULT_OK || uri == null) { call.reject("No video selected", "CANCELLED"); return }
        Thread {
            try {
                val f = copyToTemp(uri, "src")
                val p = probeFile(f)
                if (!p.getBoolean("hasVideo")) { f.delete(); call.reject("No video track", "UNSUPPORTED"); return@Thread }
                p.put("path", f.absolutePath).put("thumb", makeThumb(f))
                call.resolve(p)
            } catch (e: NoSpaceException) { call.reject(e.message, "NO_SPACE")
            } catch (e: Exception) { Log.e(tag, "import failed", e); call.reject(e.message ?: "unreadable", "UNSUPPORTED") }
        }.start()
    }

    private class NoSpaceException : Exception("Not enough storage")

    private fun copyToTemp(uri: Uri, prefix: String): File {
        val mime = context.contentResolver.getType(uri)
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "mp4"
        val out = File(dir("temp"), "${prefix}_${System.currentTimeMillis()}.$ext")
        val size = context.contentResolver.openAssetFileDescriptor(uri, "r")?.use { it.length } ?: -1L
        if (size > 0 && out.parentFile!!.usableSpace < size * 2) throw NoSpaceException()
        context.contentResolver.openInputStream(uri)!!.use { i -> out.outputStream().use { o -> i.copyTo(o) } }
        return out
    }

    // ------------------------------------------------------------ probe
    private fun probeFile(f: File): JSObject {
        val r = MediaMetadataRetriever()
        val o = JSObject()
        try {
            r.setDataSource(f.absolutePath)
            fun m(k: Int) = r.extractMetadata(k)
            var w = m(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
            var h = m(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
            val rot = m(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0
            if (rot == 90 || rot == 270) { val t = w; w = h; h = t }
            o.put("durationMs", m(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L)
            o.put("width", w).put("height", h).put("rotation", rot)
            o.put("hasVideo", m(MediaMetadataRetriever.METADATA_KEY_HAS_VIDEO) != null)
            o.put("hasAudio", m(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO) != null)
            o.put("sizeBytes", f.length())
        } finally { r.release() }
        val tracks = JSArray()
        val ex = MediaExtractor()
        try {
            ex.setDataSource(f.absolutePath)
            for (i in 0 until ex.trackCount) {
                val fmt = ex.getTrackFormat(i)
                val t = JSObject().put("mime", fmt.getString(MediaFormat.KEY_MIME))
                if (fmt.containsKey(MediaFormat.KEY_DURATION)) t.put("durationUs", fmt.getLong(MediaFormat.KEY_DURATION))
                if (fmt.containsKey(MediaFormat.KEY_SAMPLE_RATE)) t.put("sampleRate", fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE))
                if (fmt.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) t.put("channels", fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT))
                if (fmt.containsKey(MediaFormat.KEY_FRAME_RATE)) t.put("frameRate", fmt.getInteger(MediaFormat.KEY_FRAME_RATE))
                tracks.put(t)
            }
        } finally { ex.release() }
        o.put("tracks", tracks)
        return o
    }

    private fun makeThumb(f: File): String {
        val r = MediaMetadataRetriever()
        return try {
            r.setDataSource(f.absolutePath)
            val bmp = r.getFrameAtTime(0) ?: return ""
            val out = File(dir("thumbnails"), "${f.nameWithoutExtension}.jpg")
            out.outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 80, it) }
            out.absolutePath
        } catch (e: Exception) { "" } finally { r.release() }
    }

    @PluginMethod
    fun probe(call: PluginCall) {
        val p = call.getString("path") ?: return call.reject("path required")
        try { call.resolve(probeFile(File(p))) } catch (e: Exception) { call.reject(e.message, "UNSUPPORTED") }
    }

    // ------------------------------------------------------------ export (replaceable engine: MP4 H.264 + AAC)
    @PluginMethod
    fun exportSticker(call: PluginCall) {
        val path = call.getString("path") ?: return call.reject("path required")
        val startMs = call.getDouble("startMs")?.toLong() ?: 0L
        val endMs = call.getDouble("endMs")?.toLong() ?: return call.reject("endMs required")
        val muted = call.getBoolean("muted", false) ?: false
        val volume = (call.getDouble("volume") ?: 1.0).toFloat().coerceIn(0f, 1f)
        val size = call.getInt("size", 512) ?: 512
        val bitrate = call.getInt("videoBitrate", 600_000) ?: 600_000
        if (pendingExport != null) return call.reject("An export is already running", "BUSY")
        if (startMs < 0L || endMs <= startMs) return call.reject("Invalid clip range", "INVALID_RANGE")
        val source = File(path)
        if (!source.isFile) return call.reject("Source video not found", "IO_FAILED")
        val out = safeChild("exports", "sticker_${System.currentTimeMillis()}.mp4")
        if (out.parentFile!!.usableSpace < 20L * 1024 * 1024) return call.reject("Not enough storage", "NO_SPACE")
        activeOutput = out
        pendingExport = call
        main.post {
            try {
                val clip = MediaItem.ClippingConfiguration.Builder().setStartPositionMs(startMs).setEndPositionMs(endMs).build()
                val item = MediaItem.Builder().setUri(Uri.fromFile(File(path))).setClippingConfiguration(clip).build()
                val audioFx = mutableListOf<AudioProcessor>()
                if (!muted && volume != 1f) audioFx.add(volumeProcessor(volume))
                val videoFx = listOf<Effect>(Presentation.createForWidthAndHeight(size, size, Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP))
                val edited = EditedMediaItem.Builder(item).setRemoveAudio(muted).setEffects(Effects(audioFx, videoFx)).build()
                val enc = DefaultEncoderFactory.Builder(context)
                    .setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(bitrate).build()).build()
                val t = Transformer.Builder(context)
                    .setVideoMimeType(MimeTypes.VIDEO_H264).setAudioMimeType(MimeTypes.AUDIO_AAC).setEncoderFactory(enc)
                    .addListener(object : Transformer.Listener {
                        override fun onCompleted(c: Composition, r: ExportResult) {
                            stopPoll(); transformer = null; activeOutput = null; val pc = pendingExport ?: return; pendingExport = null
                            Thread {
                                try {
                                    val p = probeFile(out); p.put("path", out.absolutePath).put("thumb", makeThumb(out)); pc.resolve(p)
                                } catch (e: Exception) { out.delete(); pc.reject(e.message, "ENCODE_FAILED") }
                            }.start()
                        }
                        override fun onError(c: Composition, r: ExportResult, e: ExportException) {
                            stopPoll(); transformer = null; activeOutput = null; out.delete(); Log.e(tag, "export failed", e)
                            val pc = pendingExport ?: return; pendingExport = null
                            pc.reject("${e.errorCodeName}: ${e.message}", "ENCODE_FAILED")
                        }
                    }).build()
                transformer = t
                t.start(edited, out.absolutePath)
                poll(t)
            } catch (e: Exception) { Log.e(tag, "export setup", e); pendingExport = null; activeOutput?.delete(); activeOutput = null; call.reject(e.message, "ENCODE_FAILED") }
        }
    }

    private fun volumeProcessor(v: Float): AudioProcessor {
        val p = ChannelMixingAudioProcessor()
        for (ch in 1..2) p.putChannelMixingMatrix(ChannelMixingMatrix.create(ch, ch).scaleBy(v))
        return p
    }

    /** Emits real progress. percent = -1 means the muxer cannot report progress yet (UI shows indeterminate). */
    private fun poll(t: Transformer) {
        val holder = ProgressHolder()
        poller = object : Runnable {
            override fun run() {
                val s = t.getProgress(holder)
                val pct = if (s == Transformer.PROGRESS_STATE_AVAILABLE) holder.progress else -1
                notifyListeners("progress", JSObject().put("percent", pct))
                main.postDelayed(this, 200)
            }
        }
        main.post(poller!!)
    }
    private fun stopPoll() { poller?.let { main.removeCallbacks(it) }; poller = null }

    @PluginMethod
    fun cancelExport(call: PluginCall) {
        main.post {
            transformer?.cancel(); transformer = null; stopPoll()
            activeOutput?.delete(); activeOutput = null
            pendingExport?.reject("Cancelled", "CANCELLED"); pendingExport = null
            call.resolve()
        }
    }

    // ------------------------------------------------------------ storage
    @PluginMethod
    fun persistFile(call: PluginCall) {
        val src = File(call.getString("path") ?: return call.reject("path required"))
        val folder = call.getString("folder") ?: "stickers"
        val name = call.getString("name") ?: src.name
        try { val dst = safeChild(folder, name); src.copyTo(dst, true); call.resolve(JSObject().put("path", dst.absolutePath)) }
        catch (e: Exception) { call.reject(e.message, "IO_FAILED") }
    }

    @PluginMethod
    fun deleteFile(call: PluginCall) {
        val f = File(call.getString("path") ?: return call.reject("path required"))
        val rootPath = root.canonicalPath + File.separator
        try { if (f.canonicalPath.startsWith(rootPath)) f.delete() } catch (_: Exception) {}
        call.resolve()
    }

    @PluginMethod
    fun clearTemp(call: PluginCall) {
        if (pendingExport == null) { dir("temp").listFiles()?.forEach { it.delete() }; dir("exports").listFiles()?.forEach { it.delete() } }
        call.resolve()
    }

    @PluginMethod
    fun storageInfo(call: PluginCall) {
        fun sz(n: String) = dir(n).walkTopDown().filter { it.isFile }.sumOf { it.length() }
        call.resolve(JSObject().put("stickers", sz("stickers")).put("temp", sz("temp") + sz("exports"))
            .put("thumbnails", sz("thumbnails")).put("sources", sz("sources")).put("freeBytes", root.usableSpace))
    }

    @PluginMethod
    fun saveToGallery(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 29 && getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "storagePermResult"); return
        }
        doSave(call)
    }

    @PermissionCallback
    private fun storagePermResult(call: PluginCall) {
        if (getPermissionState("storage") == PermissionState.GRANTED) doSave(call) else call.reject("Permission denied", "PERMISSION_DENIED")
    }

    private fun doSave(call: PluginCall) {
        val src = File(call.getString("path") ?: return call.reject("path required"))
        val name = (call.getString("name") ?: src.nameWithoutExtension).replace(Regex("[^\\w\\- .]"), "_") + ".mp4"
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                val v = ContentValues().apply {
                    put(MediaStore.Video.Media.DISPLAY_NAME, name); put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
                    put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/SoundSticker")
                }
                val uri = context.contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v)!!
                context.contentResolver.openOutputStream(uri)!!.use { o -> src.inputStream().use { it.copyTo(o) } }
                call.resolve(JSObject().put("uri", uri.toString()))
            } else {
                val d = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "SoundSticker").apply { mkdirs() }
                val dst = File(d, name); src.copyTo(dst, true)
                MediaScannerConnection.scanFile(context, arrayOf(dst.absolutePath), arrayOf("video/mp4"), null)
                call.resolve(JSObject().put("uri", Uri.fromFile(dst).toString()))
            }
        } catch (e: Exception) { Log.e(tag, "save failed", e); call.reject(e.message, "IO_FAILED") }
    }

    // ------------------------------------------------------------ WhatsApp (public, documented surfaces only)
    private val waPackages = listOf("com.whatsapp", "com.whatsapp.w4b")

    @PluginMethod
    fun getWhatsAppStatus(call: PluginCall) {
        val arr = JSArray()
        for (p in waPackages) try {
            val i = context.packageManager.getPackageInfo(p, 0)
            arr.put(JSObject().put("package", p).put("version", i.versionName ?: "").put("business", p.endsWith("w4b")))
        } catch (_: Exception) {}
        call.resolve(JSObject().put("installed", arr))
    }

    @PluginMethod
    fun openWhatsApp(call: PluginCall) {
        val pkg = call.getString("package") ?: "com.whatsapp"
        val i = context.packageManager.getLaunchIntentForPackage(pkg) ?: return call.reject("Not installed", "NOT_INSTALLED")
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(i); call.resolve()
    }

    /** Sends the file as a normal video message/share. This is NOT a sticker import. */
    @PluginMethod
    fun shareFile(call: PluginCall) {
        val f = File(call.getString("path") ?: return call.reject("path required"))
        try {
            val uri = FileProvider.getUriForFile(context, context.packageName + ".soundsticker.fileprovider", f)
            val s = Intent(Intent.ACTION_SEND).apply {
                type = "video/mp4"; putExtra(Intent.EXTRA_STREAM, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                call.getString("package")?.let { setPackage(it) }
            }
            val c = Intent.createChooser(s, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(if (call.getString("package") != null) s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) else c)
            call.resolve()
        } catch (e: Exception) { call.reject(e.message, "IO_FAILED") }
    }

    /** Shares every MP4 in a local pack to WhatsApp in one Android share action.
     * This preserves each video's AAC audio, but WhatsApp may treat the items as videos;
     * it is deliberately not reported as an imported sticker-pack operation.
     */
    @PluginMethod
    fun shareFiles(call: PluginCall) {
        val paths = call.getArray("paths") ?: return call.reject("paths required")
        if (paths.length() == 0) return call.reject("No files to share", "IO_FAILED")
        val uris = ArrayList<Uri>()
        try {
            for (index in 0 until paths.length()) {
                val path = paths.getString(index) ?: continue
                val file = File(path)
                if (!file.isFile) continue
                uris.add(FileProvider.getUriForFile(context, context.packageName + ".soundsticker.fileprovider", file))
            }
            if (uris.isEmpty()) return call.reject("No readable video files", "IO_FAILED")
            val share = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
                type = "video/mp4"
                putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                call.getString("package")?.let { setPackage(it) }
                clipData = android.content.ClipData.newUri(context.contentResolver, "SoundSticker pack", uris.first()).also { clip ->
                    uris.drop(1).forEach { clip.addItem(android.content.ClipData.Item(it)) }
                }
            }
            context.startActivity(if (call.getString("package") != null) share else Intent.createChooser(share, "SoundSticker").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            call.resolve(JSObject().put("sharedCount", uris.size).put("confirmedAsStickerPack", false))
        } catch (e: Exception) {
            call.reject(e.message, "IO_FAILED")
        }
    }

    // ------------------------------------------------------------ sample inspector (for the real audio-sticker sample)
    @PluginMethod
    fun inspectSample(call: PluginCall) {
        startActivityForResult(call, Intent(Intent.ACTION_OPEN_DOCUMENT).apply { type = "*/*"; addCategory(Intent.CATEGORY_OPENABLE) }, "onSamplePicked")
    }

    @ActivityCallback
    private fun onSamplePicked(call: PluginCall?, r: ActivityResult) {
        if (call == null) return
        val uri = r.data?.data
        if (r.resultCode != Activity.RESULT_OK || uri == null) { call.reject("No file selected", "CANCELLED"); return }
        Thread {
            try { val f = copyToTemp(uri, "sample"); call.resolve(inspect(f)); f.delete() }
            catch (e: Exception) { call.reject(e.message, "IO_FAILED") }
        }.start()
    }

    private fun inspect(f: File): JSObject {
        val o = JSObject().put("sizeBytes", f.length())
        RandomAccessFile(f, "r").use { raf ->
            val head = ByteArray(minOf(32, f.length().toInt())); raf.readFully(head)
            o.put("headHex", head.joinToString(" ") { "%02x".format(it) })
            val boxes = JSArray()
            if (String(head, 0, 4, Charsets.ISO_8859_1) == "RIFF") {
                o.put("container", "RIFF/" + String(head, 8, 4, Charsets.ISO_8859_1))
                var pos = 12L; var anmf = 0
                val meta = StringBuilder()
                while (pos + 8 <= raf.length() && boxes.length() < 200) {
                    raf.seek(pos); val h = ByteArray(8); raf.readFully(h)
                    val id = String(h, 0, 4, Charsets.ISO_8859_1)
                    val len = (h[4].toLong() and 0xff) or ((h[5].toLong() and 0xff) shl 8) or ((h[6].toLong() and 0xff) shl 16) or ((h[7].toLong() and 0xff) shl 24)
                    if (id == "ANMF") anmf++ else boxes.put("$id ($len)")
                    if ((id == "EXIF" || id == "XMP ") && len < 65536) {
                        val b = ByteArray(len.toInt()); raf.readFully(b)
                        meta.append(id).append(": ").append(String(b, Charsets.ISO_8859_1).filter { it.code in 32..126 }.take(400)).append('\n')
                    }
                    pos += 8 + len + (len and 1L)
                }
                o.put("animFrames", anmf).put("metadataText", meta.toString())
            } else {
                o.put("container", "ISO-BMFF?")
                listBoxes(raf, 0, raf.length(), 0, boxes, "")
                try { o.put("probe", probeFile(f)) } catch (_: Exception) {}
            }
            o.put("chunks", boxes)
        }
        return o
    }

    private val containers = setOf("moov", "trak", "mdia", "minf", "stbl", "udta")
    private fun listBoxes(raf: RandomAccessFile, start: Long, end: Long, depth: Int, out: JSArray, indent: String) {
        var pos = start
        while (pos + 8 <= end && out.length() < 300) {
            raf.seek(pos); val h = ByteArray(8); raf.readFully(h)
            var size = ((h[0].toLong() and 0xff) shl 24) or ((h[1].toLong() and 0xff) shl 16) or ((h[2].toLong() and 0xff) shl 8) or (h[3].toLong() and 0xff)
            val type = String(h, 4, 4, Charsets.ISO_8859_1)
            if (size == 1L) { size = raf.readLong() } else if (size == 0L) size = end - pos
            if (size < 8) return
            var line = "$indent$type ($size)"
            if (type == "stsd" && pos + 24 <= end) { raf.seek(pos + 20); val e = ByteArray(4); raf.readFully(e); line += " entry=" + String(e, Charsets.ISO_8859_1) }
            out.put(line)
            if (type in containers && depth < 4) listBoxes(raf, pos + 8, minOf(end, pos + size), depth + 1, out, "$indent  ")
            if (type == "stbl") { /* children listed above */ }
            pos += size
        }
    }
}
