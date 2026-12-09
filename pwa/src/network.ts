/** Background work (indexing works, warming pages) waits when there is no network or the phone asks to save data. */
export const holdBackground=()=>!navigator.onLine||!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
