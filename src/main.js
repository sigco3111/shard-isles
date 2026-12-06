import { createStage, ENGINE_VERSION } from 'diorama-engine';
const stage = createStage(document.getElementById('cv'));
window.__shardIsles = { engine: ENGINE_VERSION, frames: () => stage.frames() };
