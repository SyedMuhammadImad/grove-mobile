'use strict';
// Dependency-free merge adapter for Expo configuration. All output keys are data
// descriptors: hostile property names cannot invoke Object.prototype setters.
const own=(value,key)=>Object.prototype.hasOwnProperty.call(value,key);
const enumerable=(value,key)=>Object.prototype.propertyIsEnumerable.call(value,key);
const keys=value=>Object.keys(value).concat(Object.getOwnPropertySymbols(value).filter(key=>enumerable(value,key)));
const data=(object,key,value)=>Object.defineProperty(object,key,{value,enumerable:true,writable:true,configurable:true});
function defaultMergeable(value){
 if(!value||typeof value!=='object')return false;
 const kind=Object.prototype.toString.call(value);
 return kind!=='[object Date]'&&kind!=='[object RegExp]'&&value.$$typeof!==(typeof Symbol==='function'&&Symbol.for?Symbol.for('react.element'):0xeac7);
}
function present(value,key){try{return key in value;}catch{return false;}}
function merge(target,source,options,depth){
 if(depth>100)throw new RangeError('Grove config merge exceeds 100 nested levels.');
 const settings={...options};
 settings.isMergeableObject=settings.isMergeableObject||defaultMergeable;
 const clone=value=>settings.clone!==false&&settings.isMergeableObject(value)?merge(Array.isArray(value)?[]:{},value,settings,depth+1):value;
 settings.cloneUnlessOtherwiseSpecified=clone;
 const sourceArray=Array.isArray(source),targetArray=Array.isArray(target);
 if(sourceArray!==targetArray)return clone(source);
 if(sourceArray)return settings.arrayMerge?settings.arrayMerge(target,source,settings):target.concat(source).map(clone);
 const result={};
 if(settings.isMergeableObject(target))for(const key of keys(target))data(result,key,clone(target[key]));
 for(const key of keys(source)){
  // Preserve deepmerge's boundary against inherited or hidden target fields.
  if(present(target,key)&&!(own(target,key)&&enumerable(target,key)))continue;
  if(present(target,key)&&settings.isMergeableObject(source[key])){
   const custom=settings.customMerge?.(key);
   data(result,key,typeof custom==='function'?custom(target[key],source[key],settings):merge(target[key],source[key],settings,depth+1));
  }else data(result,key,clone(source[key]));
 }
 return result;
}
function configMerge(target,source,options){return merge(target,source,options||{},0);}
configMerge.all=function(objects,options){
 if(!Array.isArray(objects))throw new TypeError('first argument should be an array');
 return objects.reduce((result,item)=>configMerge(result,item,options),{});
};
module.exports=configMerge;
