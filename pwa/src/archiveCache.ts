import type {ArchiveSnapshot} from './storage'
import type {Preferences} from './preferences'
/** The last stored data a screen drew, kept in memory so Gardados and «Copia dos teus datos» open in their final form. */
export const cache:{snapshot:ArchiveSnapshot|null;prefs:Preferences|null;/** Filter and order of Gardados, so coming back does not draw another order first. */browse:{query:string;sort:string}|null}={snapshot:null,prefs:null,browse:null}
export const empty:ArchiveSnapshot={hits:[],annotated:[],notes:{},folders:[],folderMap:{},searches:[],recent:[],draft:null,reading:null}
