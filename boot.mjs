const local=new URL(location.href).searchParams.get('visual')==='1';
if(local) await import('./local-workspace.mjs?v=recipes20261202');
else {await import('./inicio.js?v=entrada20261202');await Promise.all([import('./painel.js?v=padrao20261203'),import('./dashboard-voice.mjs?v=entrada20261202'),import('./barbara-chat.mjs?v=final20261201')]);}
await import('/app-barbara/assets/barbara-visuals.mjs?v=final20261201');

const {mountRecipes}=await import('./receitas.mjs?v=recipes20261202');
const recipeVoice=local?{}:await import('./dashboard-voice.mjs?v=entrada20261202');
mountRecipes({local,requestExplanation:recipeVoice.requestRecipeExplanation,stopExplanation:recipeVoice.stopRecipeExplanation});
