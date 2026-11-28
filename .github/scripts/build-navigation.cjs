"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const DEFAULT_MARKERS=/\/\* NAV_DEFAULTS_START \*\/[\s\S]*?\/\* NAV_DEFAULTS_END \*\//g;
function scriptJson(value){return JSON.stringify(value).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");}
function coreFromHtml(html){
 const core=html.match(/<script id="nav-core">([\s\S]*?)<\/script>/);
 if(!core)throw new Error("HTML 模板缺少 nav-core。");
 const box={URL,crypto:crypto.webcrypto};vm.createContext(box);vm.runInContext(core[1],box,{timeout:1000});return box.NavCore;
}
function compile(template,rawConfig){
 const C=coreFromHtml(template),data=JSON.parse(JSON.stringify(C.upgradeSavedData(rawConfig)));
 const revision=crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0,20);
 if([...template.matchAll(DEFAULT_MARKERS)].length!==1)throw new Error("HTML 模板的配置标记缺失或重复。");
 const releasePattern=/<script id="nav-release">[\s\S]*?<\/script>/g;
 if([...template.matchAll(releasePattern)].length!==1)throw new Error("HTML 模板缺少发布标记。");
 let html=template.replace(DEFAULT_MARKERS,()=>"/* NAV_DEFAULTS_START */const DEFAULTS="+scriptJson(data)+";/* NAV_DEFAULTS_END */");
 html=html.replace(releasePattern,()=>'<script id="nav-release">globalThis.NavRelease='+scriptJson({built:true,revision})+';</script>');
 html=html.replace(/(<title>)[\s\S]*?(<\/title>)/,()=>"<title>"+data.preferences.title.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))+"</title>");
 const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];scripts.forEach((s,i)=>new vm.Script(s[1],{filename:"built-script-"+i+".js"}));
 if(JSON.stringify(coreFromHtml(html).defaults())!==JSON.stringify(data))throw new Error("生成结果与配置文件不一致。");
 return {html,data,revision};
}
function build(options={}){
 const repoRoot=path.resolve(options.repoRoot||process.cwd()),sourceDir=path.resolve(options.sourceDir||path.join(repoRoot,"Navigation Menu")),outputDir=path.resolve(options.outputDir||path.join(repoRoot,"dist"));
 const relative=path.relative(outputDir,sourceDir);if(relative===""||(!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative)))throw new Error("输出目录不能覆盖源码目录或其上级目录。");
 const configPath=path.join(sourceDir,"config.json");if(fs.statSync(configPath).size>2000000)throw new Error("config.json 超过 2 MB。");
 let config;try{config=JSON.parse(fs.readFileSync(configPath,"utf8").replace(/^\uFEFF/,""));}catch(e){throw new Error("config.json 不是有效 JSON："+e.message);}
 const result=compile(fs.readFileSync(path.join(sourceDir,"index.html"),"utf8"),config);
 const moduleDir=path.join(outputDir,"Navigation Menu");fs.mkdirSync(moduleDir,{recursive:true});
 function write(target,contents){const temporary=target+".tmp";fs.writeFileSync(temporary,contents,"utf8");fs.renameSync(temporary,target);}
 write(path.join(moduleDir,"index.html"),result.html);write(path.join(moduleDir,"config.json"),JSON.stringify(result.data,null,2)+"\n");
 write(path.join(outputDir,"index.html"),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=Navigation%20Menu/"><title>我的导航</title><p><a href="Navigation%20Menu/">打开我的导航</a></p><script>location.replace("Navigation%20Menu/"+location.search+location.hash)</script></html>');
 write(path.join(outputDir,".nojekyll"),"");
 return {revision:result.revision,sites:result.data.sites.length,outputDir};
}
if(require.main===module){
 try{const args=process.argv.slice(2),options={};for(let i=0;i<args.length;i+=2){if(!["--source","--out"].includes(args[i])||!args[i+1])throw new Error("用法：node .github/scripts/build-navigation.cjs [--source 文件夹] [--out 文件夹]");options[args[i]==="--source"?"sourceDir":"outputDir"]=args[i+1];}console.log(JSON.stringify(build(options),null,2));}
 catch(e){console.error("生成失败："+e.message);process.exitCode=1;}
}
module.exports={build,compile,coreFromHtml};
