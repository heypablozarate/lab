import {feed} from './feed.js'
import {lastChapter} from './last.js'
import {contrasts} from './contrast.js'
import {quality,study,method} from './sequence.js'
import {director,$} from './motion.js'
import {navigation} from './navigation.js'
import {projector,reels,negative,preparePlates} from './projector.js'
import {exercise} from './exercise.js'
import {prepareReading} from './reading.js'
const local=JSON.parse($('#local').textContent)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const api={...local,reduced,...director(reduced)}
api.projection=projector(api)
api.jump=navigation(api)
prepareReading(api)
reels(api)
preparePlates(api)
if($('#desk')){quality(api);study(api);method(api,negative);contrasts(api);feed(api);exercise(api);lastChapter(api)}
document.documentElement.classList.add('ready')
