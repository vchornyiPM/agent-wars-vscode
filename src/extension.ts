import * as vscode from 'vscode';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
export function activate(context:vscode.ExtensionContext){
 let panel:vscode.WebviewPanel|undefined, latest:any=context.workspaceState.get('match'), owner:vscode.Webview|undefined;
 const root=context.extensionUri, views=new Set<vscode.Webview>();
 function bind(view:vscode.Webview, hide:()=>void){
  const uri=(p:string)=>view.asWebviewUri(vscode.Uri.joinPath(root,p)).toString();
  view.options={enableScripts:true,localResourceRoots:[vscode.Uri.joinPath(root,'out'),vscode.Uri.joinPath(root,'media')]};
  const nonce=randomBytes(16).toString('hex');
  view.html=readFileSync(vscode.Uri.joinPath(root,'src/webview/index.html').fsPath,'utf8').replaceAll('__SOURCE__',view.cspSource).replaceAll('__NONCE__',nonce).replace('__GAME__',uri('out/game.js')).replace('__ICON__',uri('media/codex.png'));
  views.add(view);
  view.onDidReceiveMessage(m=>{
   if(m?.type==='focus'){for(const v of views)if(v!==view)v.postMessage({type:'freeze'});owner=view;view.postMessage({type:'restore',state:latest})}
   if(m?.type==='save'&&owner===view){latest=m.state;if(m.flush)void context.workspaceState.update('match',latest)}
   if(m?.type==='copy'&&typeof m.code==='string'&&/^[A-Z0-9]{6}$/.test(m.code))void vscode.env.clipboard.writeText(m.code);
   if(m?.type==='hide')hide()
  });
  return ()=>{views.delete(view);if(owner===view){owner=undefined;void context.workspaceState.update('match',latest)}}
 }
 function attach(p:vscode.WebviewPanel){panel=p;const cleanup=bind(p.webview,()=>p.dispose());p.onDidDispose(()=>{cleanup();panel=undefined});p.onDidChangeViewState(()=>p.webview.postMessage({type:p.visible?'wake':'freeze'}))}
 function open(){if(panel){panel.reveal(vscode.ViewColumn.One);return}attach(vscode.window.createWebviewPanel('agentWars.match','Agent Wars',vscode.ViewColumn.One,{retainContextWhenHidden:true}))}
 const status=vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left,5);status.text='$(game) Codex vs Claude';status.command='agentWars.open';status.show();
 context.subscriptions.push(status,vscode.commands.registerCommand('agentWars.open',open),vscode.commands.registerCommand('agentWars.start',open),vscode.commands.registerCommand('agentWars.sidebar',()=>vscode.commands.executeCommand('agentWars.sidebarView.focus')),
 vscode.window.registerWebviewPanelSerializer('agentWars.match',{async deserializeWebviewPanel(p,state){latest=state??latest;attach(p)}}),
 vscode.window.registerWebviewViewProvider('agentWars.sidebarView',{resolveWebviewView(v){const cleanup=bind(v.webview,()=>void vscode.commands.executeCommand('workbench.action.closeSidebar'));v.onDidDispose(cleanup);v.onDidChangeVisibility(()=>v.webview.postMessage({type:v.visible?'wake':'freeze'}))}},{webviewOptions:{retainContextWhenHidden:true}}))
}
