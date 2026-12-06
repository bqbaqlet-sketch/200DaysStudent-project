import fs from 'node:fs';
import path from 'node:path';
export function synchronizeOutdoorSurfaces(html,root,nl){
 const begin='// BEGIN OUTDOOR_SURFACES',end='// END OUTDOOR_SURFACES',source=fs.readFileSync(path.join(root,'assets/world/outdoor-surfaces.js'),'utf8').trim(),block=[begin,source,end].join('\n').replace(/\r?\n/g,nl),first=html.indexOf(begin);
 if(first>=0){const last=html.indexOf(end,first);if(last<0)throw Error('Incomplete outdoor surface sampler');return html.slice(0,first)+block+html.slice(last+end.length);}
 const anchor=html.includes('// BEGIN OUTDOOR_PEDESTRIANS')?'// BEGIN OUTDOOR_PEDESTRIANS':'// BEGIN SEASON_WEATHER';
 if(html.split(anchor).length!==2)throw Error('Missing outdoor surface hook');return html.replace(anchor,()=>block+nl+anchor);
}
