import {weeklyClasses as fixtures} from '../dist/data/weekly-defaults.js';
import {setWeekly} from '../dist/data/weekly.js';
import {events,demoEvents} from '../dist/repository.js';
import {breathworkEvents} from '../dist/data/breathwork-events.js';
import {iceEvents} from '../dist/data/ice-events.js';
setWeekly(structuredClone(fixtures));
events.splice(0,events.length,...structuredClone([...demoEvents,...breathworkEvents,...iceEvents]));
