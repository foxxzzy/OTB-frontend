import {loadLegalBundle,assertPublishable,assertCurrentAppBundle} from './model.mjs';
try{const bundle=await loadLegalBundle();await assertCurrentAppBundle(bundle);assertPublishable(bundle);console.log('Legal release content/configuration gates passed. This is not legal certification or proof of hosted deployment.');}
catch(error){console.error(error.message);process.exitCode=1;}
