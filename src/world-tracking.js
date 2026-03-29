import './world-tracking.css'

import { tapPlaceComponent } from './components/tap-place'
import { initModelTuning } from './components/model-tuning'
import { initModelSwitcher } from './components/model-switcher'

AFRAME.registerComponent('tap-place', tapPlaceComponent)
initModelTuning()
initModelSwitcher()
