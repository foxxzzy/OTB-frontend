// EAS project/app identifiers are supplied by the owner, never invented here.
module.exports=({config})=>{
 if(process.env.EAS_BUILD_PROFILE==='production'){
  let api;
  try{api=new URL(process.env.EXPO_PUBLIC_API_URL?.trim());}catch{/* Report invalid or missing configuration below. */}
  if(!api||api.protocol!=='https:'||api.username||api.password||api.search||api.hash||api.pathname!=='/'||
   !api.hostname.includes('.')||/^(?:\d+\.){3}\d+$/.test(api.hostname)||api.hostname.startsWith('[')||
   /(?:^|\.)(?:localhost|local|test|invalid|example)$|(?:^|\.)example\.(?:com|org|net)$/i.test(api.hostname)){
   throw new Error('Production API configuration BLOCKED: set EXPO_PUBLIC_API_URL to the public HTTPS API origin (without /api) in the EAS production environment.');
  }
 }
 if(process.env.OTB_LEGAL_RELEASE==='1'||process.env.EAS_BUILD_PROFILE==='production'){
  try{require('node:child_process').execFileSync(process.execPath,[require('node:path').join(__dirname,'scripts/legal/validate-release.mjs')],{cwd:__dirname,stdio:'pipe',encoding:'utf8',timeout:30_000});}
  catch(error){throw new Error('Legal publication/release BLOCKED. Run npm run legal:release for details.\n'+String(error.stderr||''));}
 }
 const regression=process.env.EXPO_PUBLIC_OTB_TEST_ENV==='1';
 const projectId=process.env.EXPO_PUBLIC_EAS_PROJECT_ID || config.extra?.eas?.projectId;
 return {...config,...(regression?{name:'OTB Regression',scheme:'otb-regression'}:{}),
  extra:{...config.extra,...(projectId?{eas:{...config.extra?.eas,projectId}}:{})},
  ios:{...config.ios,...(process.env.OTB_IOS_BUNDLE_IDENTIFIER?{bundleIdentifier:process.env.OTB_IOS_BUNDLE_IDENTIFIER}:{}),...(regression?{bundleIdentifier:'dev.otb.regression'}:{})},
  android:{...config.android,...(process.env.OTB_ANDROID_PACKAGE?{package:process.env.OTB_ANDROID_PACKAGE}:{}),...(process.env.GOOGLE_SERVICES_JSON?{googleServicesFile:process.env.GOOGLE_SERVICES_JSON}:{}),...(regression?{package:'dev.otb.regression'}:{})},
 };
};
