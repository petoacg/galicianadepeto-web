/**
 * The tab a screen belongs to. A screen opened from inside a tab stays in that tab (`tab` on its
 * route): a saved search opened from Gardados is a step of Gardados, so the bar does not jump to
 * Buscar under the finger. Otherwise, as GalicianaApp.kt: history, backup and Axustes (opened from
 * Inicio's gear) fall through to Buscar.
 */
export function activeTab(screen:string,tab?:unknown):RootTab {
  if(screen==='saved')return 'saved';
  if(screen==='find')return 'find';
  if(tab==='find')return 'find';
  if(screen==='home'||screen==='explore')return screen;
  if(tab==='home'||tab==='explore'||tab==='saved')return tab;
  return ['explore','hemeroteca','day','collections','data','record'].includes(screen)?'explore':'home';
}

export type RootTab='home'|'explore'|'saved'|'find';
export interface NavigationRoute {screen:string;[key:string]:unknown}
export interface NavigationState<R extends NavigationRoute>{route:R;gdpetoIndex:number;gdpetoScroll:number;[key:string]:unknown}
export interface NavigationAdapter<R extends NavigationRoute>{
 state():unknown;
 locationRoute():R;
 routeUrl(route:R):string;
 replace(state:NavigationState<R>,route:R):void;
 push(state:NavigationState<R>,route:R):void;
 go(delta:number):void;
 scroll():number;
 changed(route:R):void;
}
/**
 * GalicianaApp popUpTo(home)+launchSingleTop. Browser Back at Home is left to the host.
 * Each tab keeps its own stack, as on an iPhone: leaving Gardados three steps deep and coming back
 * finds those three steps again. The browser keeps one line of history, so the stack of the tab being
 * left is noted here and pushed again when that tab is chosen. Choosing the tab already shown goes
 * back to its first screen; choosing it there scrolls to the top (the caller does that on 'top').
 */
export class RootHistoryNavigator<R extends NavigationRoute>{
 private current:NavigationState<R>;
 private pending:RootTab|undefined;
 private readonly tabScroll=new Map<RootTab,number>();
 /** The steps of the line shown, by index, as last seen. */
 private entries:NavigationState<R>[]=[];
 /** The steps above the root of each tab not shown (index 1 onwards). */
 private readonly stacks=new Map<RootTab,NavigationState<R>[]>();
 constructor(private readonly adapter:NavigationAdapter<R>,private readonly home:R){
  const incoming=this.readState(),route=incoming?.route??adapter.locationRoute();
  if(incoming&&(incoming.gdpetoIndex>0||route.screen==='home'))this.current=incoming;
  else {
   const root=this.make(home,0,route.screen==='home'?(incoming?.gdpetoScroll??0):0);
   adapter.replace(root,home);
   this.current=root;
   if(route.screen!=='home'){this.current=this.make(route,1,incoming?.gdpetoScroll??0);adapter.push(this.current,route)}
   this.entries[0]=root;
  }
  this.entries[this.current.gdpetoIndex]=this.current;
 }
 /** The tab of the line shown: the one at its root, as the bar shows it. */
 private tabShown():RootTab{
  const index=this.current.gdpetoIndex;if(index===0)return 'home';
  const root=this.entries[1]?.route??(index===1?this.current.route:undefined);
  if(root?.screen==='explore'||root?.screen==='saved'||root?.screen==='find')return root.screen;
  if(root)return 'home';
  return activeTab(this.current.route.screen,this.current.route.tab);
 }
 private note(state:NavigationState<R>,cut=false){if(cut)this.entries.length=state.gdpetoIndex;this.entries[state.gdpetoIndex]=state}
 get route():R{return this.current.route}
 /** Called after listeners are installed; repairs Home entries pushed by the previous shell. */
 ready():void{if(this.current.route.screen==='home'&&this.current.gdpetoIndex>0)this.selectTab('home')}
 private readState():NavigationState<R>|undefined{
  const state=this.adapter.state() as Partial<NavigationState<R>>|null;
  return state&&typeof state.route?.screen==='string'&&Number.isInteger(state.gdpetoIndex)&&state.gdpetoIndex!>=0?
   {...state,route:state.route,gdpetoIndex:state.gdpetoIndex!,gdpetoScroll:typeof state.gdpetoScroll==='number'?state.gdpetoScroll:0} as NavigationState<R>:undefined;
 }
 private make(route:R,index:number,scroll=0):NavigationState<R>{return{route,gdpetoIndex:index,gdpetoScroll:scroll}}
 private publish(state:NavigationState<R>):void{
  const same=this.current.gdpetoIndex===state.gdpetoIndex&&this.current.gdpetoScroll===state.gdpetoScroll&&this.adapter.routeUrl(this.current.route)===this.adapter.routeUrl(state.route);
  this.current=state;this.note(state);if(!same)this.adapter.changed(state.route);
 }
 private saveCurrent():void{
  const state=this.readState()??this.current;
  const scroll=this.adapter.scroll();this.current={...state,gdpetoScroll:scroll};
  this.adapter.replace(this.current,this.current.route);this.note(this.current);
  if(['home','explore','saved','find'].includes(this.current.route.screen))this.tabScroll.set(this.current.route.screen as RootTab,scroll);
 }
 navigate(next:R,replace=false):void{
  // A root transition is atomic; do not insert a child into a branch being removed.
  if(this.pending!==undefined)return;
  this.saveCurrent();
  const sameUrl=this.adapter.routeUrl(next)===this.adapter.routeUrl(this.current.route);
  const state=this.make(next,replace||sameUrl?this.current.gdpetoIndex:this.current.gdpetoIndex+1);
  if(replace||sameUrl)this.adapter.replace(state,next);else this.adapter.push(state,next);
  this.current=state;this.note(state,!(replace||sameUrl));this.adapter.changed(next);
 }
 /** Returns 'top' when the tab is already at its first screen: the caller scrolls it to the top. */
 selectTab(target:RootTab):'top'|void{
  if(this.pending!==undefined){this.pending=target;return}
  const index=this.current.gdpetoIndex,shown=this.tabShown();
  if(shown===target){
   if(target==='home'?index===0:index===1&&this.current.route.screen===target)return 'top';
   // The tab shown, chosen again: back to its first screen.
   this.stacks.delete(target);
  }else{
   this.saveCurrent();
   // What the tab being left had open waits for it; a line half known (after a reload) is not kept.
   const steps=this.entries.slice(1,index+1);
   if(steps.length===index&&steps.every(Boolean))this.stacks.set(shown,steps.map(s=>{const {gdpOverlay:_,...rest}=s as NavigationState<R>&{gdpOverlay?:unknown};return rest as NavigationState<R>}));
   else this.stacks.delete(shown);
  }
  if(shown===target)this.saveCurrent();
  if(index>0){this.pending=target;this.adapter.go(-index);return}
  this.finishTab(target);
 }
 /** Inicio as an action (from the reader, from a backup): Home's first screen, leaving what was open. */
 goHome():void{
  if(this.pending!==undefined){this.pending='home';return}
  this.stacks.delete('home');this.stacks.delete(this.tabShown());
  if(this.current.gdpetoIndex===0)return;
  this.saveCurrent();this.pending='home';this.adapter.go(-this.current.gdpetoIndex);
 }
 back():void{
  if(this.pending!==undefined)return;
  this.saveCurrent();this.adapter.go(-1);
 }
 private finishTab(target:RootTab):void{
  const root=this.readState()??this.make(this.home,0,this.tabScroll.get('home')??0);
  this.entries=[root];
  const saved=this.stacks.get(target)??[];this.stacks.delete(target);
  const steps=saved.length||target==='home'?saved:[this.make({screen:target} as R,1,this.tabScroll.get(target)??0)];
  if(!steps.length){this.publish(root);return}
  steps.forEach((step,i)=>{const state={...step,gdpetoIndex:i+1};this.adapter.push(state,state.route);this.entries[i+1]=state;this.current=state});
  this.adapter.changed(this.current.route);
 }
 /** Both popstate and hashchange call this; consuming a pending target is idempotent. */
 handlePop():void{
  let state=this.readState();
  if(this.pending!==undefined){
   if(!state||state.gdpetoIndex!==0)return;
   // Earlier shells could start a deep link at index zero. Repair that root
   // before consuming the tab target instead of leaving the transition pending.
   if(state.route.screen!=='home'){
    state=this.make(this.home,0,this.tabScroll.get('home')??0);
    this.adapter.replace(state,this.home);
   }
   const target=this.pending;this.pending=undefined;this.finishTab(target);return;
  }
  if(!state){state=this.make(this.adapter.locationRoute(),this.current.gdpetoIndex+1);this.adapter.replace(state,state.route);this.note(state,true)}
  this.publish(state);
 }
}
