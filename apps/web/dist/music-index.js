// Only catalogue metadata is sent to the search UI, never the complete lyrics archive.
export const musicIndex=[];
if(typeof window!=='undefined'){
 try{const response=await fetch('/api/v1/music-index',{cache:'no-store'});if(response.ok)musicIndex.push(...((await response.json()).data||[]));}catch{}
}
