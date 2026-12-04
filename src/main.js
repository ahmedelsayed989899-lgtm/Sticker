import './styles/app.css';
import { register, go } from './app/router.js';
import { setLang } from './app/i18n.js';
import * as db from './services/storage-manager.js';
import { splash, home } from './screens/start.js';
import { importScreen, editor } from './screens/create.js';
import { process, preview } from './screens/process.js';
import { stickers, packs, packDetail } from './screens/library.js';
import { settings, applyTheme } from './screens/settings.js';

register('splash', splash); register('home', home); register('import', importScreen); register('editor', editor);
register('process', process); register('preview', preview); register('stickers', stickers); register('packs', packs);
register('pack', packDetail); register('settings', settings);

await db.init();
setLang(db.settings().lang); applyTheme(db.settings().theme);
go('splash');
