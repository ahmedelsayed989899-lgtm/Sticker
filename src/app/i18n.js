const D = {
ar: {
 appName:'ساوند ستيكر', tagline:'حوّل فيديو بصوته الأصلي إلى ملصق صوتي', createSticker:'إنشاء ملصق صوتي', myStickers:'ملصقاتي', myPacks:'حزم الملصقات', settings:'الإعدادات',
 recent:'آخر المشاريع', noRecent:'لا توجد ملصقات بعد. اختر فيديو لتبدأ.', back:'رجوع', cancel:'إلغاء', ok:'حسنًا', save:'حفظ الملصق', saveGallery:'حفظ في المعرض', share:'مشاركة كفيديو', sendWA:'فتح واتساب', rename:'إعادة تسمية', del:'حذف', confirmDel:'سيتم حذف الملصق نهائيًا. هل تريد المتابعة؟', name:'الاسم',
 pick:'اختيار فيديو', picking:'جارٍ نسخ الفيديو وقراءته…', duration:'المدة', size:'الحجم', resolution:'الأبعاد', pickHint:'اختر فيديو MP4 أو MOV أو أي صيغة يدعمها هاتفك.',
 play:'تشغيل', pause:'إيقاف', replay:'إعادة', start:'البداية', end:'النهاية', volume:'مستوى الصوت', mute:'كتم الصوت', reset:'إعادة الضبط', create:'معالجة الملصق', clip:'المقطع المحدد',
 maxClip:'أقصى طول للمقطع {s} ثوانٍ (قيمة غير مؤكدة، تُراجع بعد فحص عينة حقيقية).', noAudio:'هذا الفيديو بلا صوت. سيُنتج مقطعًا صامتًا ولن يُسمّى ملصقًا صوتيًا.',
 processing:'جارٍ المعالجة', stage_validate:'فحص الفيديو والصوت', stage_encode:'ترميز الفيديو والصوت', stage_verify:'التحقق من الملف الناتج', unknownProgress:'جارٍ الترميز…',
 kind_sound:'MP4 بصوت أصلي (مصدر ملصق صوتي)', kind_silent:'مقطع متحرك صامت (ليس ملصقًا صوتيًا)', kind_invalid:'ملف غير صالح',
 unverified:'لم يؤكد واتساب قبول هذا الملف بعد. تحقق على جهاز حقيقي.', avDelta:'فرق مدة الصوت والصورة: {ms} مللي ثانية', avUnknown:'تعذر قياس فرق مدة الصوت والصورة.',
 waNone:'واتساب غير مثبت على هذا الهاتف.', waOpened:'فتحنا واتساب والملف محفوظ في المعرض (Movies/SoundSticker). أكمل من واتساب: الملصقات ← إنشاء ملصق ← اختر الفيديو ← إضافة صوت ← الصوت الأصلي. لا نعرف إن أضفته فعلًا.', waNote:'واجهة واتساب العامة لا تدعم استيراد ملصق صوتي. الإنشاء يتم من داخل واتساب (إصدار تجريبي حسب التقارير).',
 saved:'تم حفظ الملصق والفيديو الأصلي بصوته.', savedGallery:'تم الحفظ في المعرض.', originalSavedWithAudio:'الفيديو الأصلي وصوته محفوظان', originalSaved:'الفيديو الأصلي محفوظ',
 err_CANCELLED:'تم الإلغاء.', err_UNSUPPORTED:'الملف غير مدعوم أو تالف. جرّب فيديو آخر.', err_NO_SPACE:'المساحة غير كافية. احذف ملفات ثم أعد المحاولة.', err_ENCODE_FAILED:'فشل ترميز الفيديو. جرّب مقطعًا أقصر أو جودة أقل.', err_INVALID_OUTPUT:'الملف الناتج لا يطابق المواصفات المطلوبة.', err_IO_FAILED:'تعذر قراءة الملف أو كتابته.', err_PERMISSION_DENIED:'لم تُمنح صلاحية الكتابة. فعّلها من إعدادات التطبيق لحفظ الملف في المعرض.', err_NOT_INSTALLED:'واتساب غير مثبت.', err_generic:'حدث خطأ غير متوقع.', details:'التفاصيل التقنية',
 lang:'اللغة', theme:'المظهر', dark:'داكن', light:'فاتح', quality:'جودة الفيديو الافتراضية', q_low:'منخفضة', q_medium:'متوسطة', q_high:'عالية', defVolume:'مستوى الصوت الافتراضي',
 storage:'التخزين', stStickers:'الملصقات', stTemp:'ملفات مؤقتة', stFree:'المساحة الحرة', clearCache:'مسح الملفات المؤقتة', cleared:'تم المسح.',
 about:'عن التطبيق', version:'الإصدار', privacy:'الخصوصية', privacyText:'كل المعالجة تتم على جهازك دون إنترنت. لا نرسل فيديوهاتك أو صوتك إلى أي خادم.',
 inspector:'فاحص العينة', inspectorHint:'اختر ملصق واتساب صوتيًا حقيقيًا (ملف مُصدَّر) لعرض بنيته: الحاويات والمسارات والبيانات الوصفية.', inspectBtn:'اختيار ملف للفحص',
 newPack:'حزمة جديدة', packName:'اسم الحزمة', addToPack:'إضافة إلى حزمة', removeFromPack:'إزالة من الحزمة', exportPack:'حفظ الملفات في المعرض', sendPackWA:'إرسال الحزمة إلى واتساب', sendPackNote:'سيتم إرسال المقاطع كفيديوهات مع صوتها الأصلي. هذا لا يضيفها تلقائيًا إلى درج الملصقات.', packShared:'تم فتح مشاركة {n} مقاطع إلى واتساب مع الصوت.', emptyPack:'الحزمة فارغة.', noPacks:'لا توجد حزم بعد.', noStickers:'لا توجد ملصقات محفوظة.',
 packNote:'الحزم هنا مجموعات محلية. حزم واتساب الرسمية صامتة فقط (WebP) ولا تدعم الصوت.', packSaved:'حُفظ {n} ملفات في المعرض.'
},
en: {
 appName:'SoundSticker', tagline:'Turn a video with its original audio into a sound sticker', createSticker:'Create audio sticker', myStickers:'My stickers', myPacks:'Sticker packs', settings:'Settings',
 recent:'Recent projects', noRecent:'No stickers yet. Pick a video to start.', back:'Back', cancel:'Cancel', ok:'OK', save:'Save sticker', saveGallery:'Save to gallery', share:'Share as video', sendWA:'Open WhatsApp', rename:'Rename', del:'Delete', confirmDel:'This sticker will be deleted permanently. Continue?', name:'Name',
 pick:'Choose video', picking:'Copying and reading the video…', duration:'Duration', size:'Size', resolution:'Dimensions', pickHint:'Pick an MP4, MOV or any format your phone supports.',
 play:'Play', pause:'Pause', replay:'Replay', start:'Start', end:'End', volume:'Volume', mute:'Mute', reset:'Reset', create:'Process sticker', clip:'Selected clip',
 maxClip:'Maximum clip length is {s} s (unverified value; to be revised after inspecting a real sample).', noAudio:'This video has no audio. The result will be a silent clip and will not be called an audio sticker.',
 processing:'Processing', stage_validate:'Checking video and audio', stage_encode:'Encoding video and audio', stage_verify:'Verifying the output file', unknownProgress:'Encoding…',
 kind_sound:'MP4 with original audio (sound sticker source)', kind_silent:'Silent animated clip (not an audio sticker)', kind_invalid:'Invalid file',
 unverified:'WhatsApp has not confirmed it accepts this file. Verify on a real device.', avDelta:'Audio/video duration difference: {ms} ms', avUnknown:'Could not measure audio/video duration difference.',
 waNone:'WhatsApp is not installed on this phone.', waOpened:'WhatsApp is open and the file is saved in your gallery (Movies/SoundSticker). Finish inside WhatsApp: Stickers → Create sticker → pick the video → Add sound → Original sound. We cannot tell whether you added it.', waNote:'WhatsApp’s public API cannot import an audio sticker. Creation happens inside WhatsApp (beta, per reports).',
 saved:'Sticker and original video with its audio saved.', savedGallery:'Saved to gallery.', originalSavedWithAudio:'Original video and audio preserved', originalSaved:'Original video preserved',
 err_CANCELLED:'Cancelled.', err_UNSUPPORTED:'This file is unsupported or corrupted. Try another video.', err_NO_SPACE:'Not enough storage. Free some space and retry.', err_ENCODE_FAILED:'Video encoding failed. Try a shorter clip or lower quality.', err_INVALID_OUTPUT:'The output does not match the required specification.', err_IO_FAILED:'The file could not be read or written.', err_PERMISSION_DENIED:'Write permission was denied. Enable it in app settings to save to the gallery.', err_NOT_INSTALLED:'WhatsApp is not installed.', err_generic:'Something unexpected went wrong.', details:'Technical details',
 lang:'Language', theme:'Theme', dark:'Dark', light:'Light', quality:'Default video quality', q_low:'Low', q_medium:'Medium', q_high:'High', defVolume:'Default volume',
 storage:'Storage', stStickers:'Stickers', stTemp:'Temporary files', stFree:'Free space', clearCache:'Clear temporary files', cleared:'Cleared.',
 about:'About', version:'Version', privacy:'Privacy', privacyText:'All processing happens on your device, offline. Your videos and audio are never sent to a server.',
 inspector:'Sample inspector', inspectorHint:'Pick a real WhatsApp audio sticker (an exported file) to show its structure: containers, tracks and metadata.', inspectBtn:'Choose file to inspect',
 newPack:'New pack', packName:'Pack name', addToPack:'Add to pack', removeFromPack:'Remove from pack', exportPack:'Save files to gallery', sendPackWA:'Send pack to WhatsApp', sendPackNote:'The clips are shared as videos with their audio. This does not automatically import them into the sticker tray.', packShared:'Opened WhatsApp sharing for {n} clips with audio.', emptyPack:'This pack is empty.', noPacks:'No packs yet.', noStickers:'No saved stickers.',
 packNote:'Packs here are local collections. WhatsApp’s official packs are silent WebP only and cannot carry audio.', packSaved:'{n} files saved to gallery.'
}};
let lang = 'ar';
export function setLang(l) { lang = l; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; }
export const getLang = () => lang;
export const t = (k, v = {}) => (D[lang][k] ?? D.en[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
export const errText = (e) => t(`err_${e?.code}`) === `err_${e?.code}` ? t('err_generic') : t(`err_${e.code}`);
