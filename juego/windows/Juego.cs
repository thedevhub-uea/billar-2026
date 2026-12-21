using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Inicio {
    public static readonly string Datos=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Pocket Chaos");
    public static byte[] Recurso(string name) {
        using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}
    }
    [STAThread]
    static int Main(string[] args) {
        AppDomain.CurrentDomain.AssemblyResolve+=(sender,e)=>{
            string name=new AssemblyName(e.Name).Name;
            if(name!="Microsoft.Web.WebView2.Core" && name!="Microsoft.Web.WebView2.WinForms")return null;
            return Assembly.Load(Recurso(name+".dll"));
        };
        bool test=args.Length>0 && args[0]=="--prueba";
        try {
            Directory.CreateDirectory(Datos);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            return Ejecutar(test);
        } catch(Exception ex) {
            if(!test)MessageBox.Show(ex.Message,"Pocket Chaos");
            else Console.Error.WriteLine(ex);
            return 1;
        }
    }
    static int Ejecutar(bool test) {
        string loader=Path.Combine(Datos,"WebView2Loader.dll");
        var bytes=Recurso("WebView2Loader.dll");
        if(!File.Exists(loader)||!System.Linq.Enumerable.SequenceEqual(bytes,File.ReadAllBytes(loader)))
            File.WriteAllBytes(loader,bytes);
        CoreWebView2Environment.SetLoaderDllFolderPath(Datos);
        using(var game=new Juego(test)){Application.Run(game);return game.result;}
    }
}

class Juego:Form {
    const string Url="https://pocketchaos.localhost/";
    readonly WebView2 web=new WebView2{Dock=DockStyle.Fill};
    readonly Timer timer=new Timer{Interval=2000};
    readonly bool test;
    bool checking;
    bool? mouse;
    FormWindowState previous;
    public int result;
    public Juego(bool prueba) {
        test=prueba;
        Text="Pocket Chaos";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(10,18,22);
        web.DefaultBackgroundColor=BackColor;
        Controls.Add(web);
        StartPosition=FormStartPosition.CenterScreen;
        ClientSize=new Size(1100,680);
        if(test){Opacity=0;ShowInTaskbar=false;result=2;}
        else WindowState=FormWindowState.Maximized;
        FormClosed+=(s,e)=>timer.Dispose();
    }
    void Fail(Exception ex){
        result=1;
        if(test)Console.Error.WriteLine(ex);
        else MessageBox.Show(ex.Message,"Pocket Chaos");
        Close();
    }
    protected override async void OnShown(EventArgs args){
        base.OnShown(args);
        try {
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Inicio.Datos,test?"Pruebas":"Perfil"));
            await web.EnsureCoreWebView2Async(env);
            var core=web.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.AddWebResourceRequestedFilter(Url,CoreWebView2WebResourceContext.Document);
            core.WebResourceRequested+=(s,e)=>{
                e.Response=env.CreateWebResourceResponse(new MemoryStream(Inicio.Recurso("Jugar.html")),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
            };
            core.NavigationStarting+=(s,e)=>e.Cancel=e.Uri!=Url;
            core.ContainsFullScreenElementChanged+=(s,e)=>{
                if(core.ContainsFullScreenElement){
                    previous=WindowState;WindowState=FormWindowState.Normal;
                    FormBorderStyle=FormBorderStyle.None;Bounds=Screen.FromControl(this).Bounds;
                }else{FormBorderStyle=FormBorderStyle.Sizable;WindowState=previous;}
            };
            timer.Tick+=async(s,e)=>await CheckMouse();
            core.NavigationCompleted+=async(s,e)=>{
                try {
                    if(!e.IsSuccess)throw new Exception(e.WebErrorStatus.ToString());
                    web.Focus();mouse=null;
                    await CheckMouse();
                    if(!test){timer.Start();return;}
                    for(int i=0;i<60;i++){
                        await Task.Delay(150);
                        var ok=await core.ExecuteScriptAsync("balls.length===16 && table.naturalWidth>0 && canvas.width>0 && !!skins[1] && mouseConnected==="+(mouse==true?"true":"false"));
                        if(ok=="true"){
                            if(Environment.GetCommandLineArgs().Length>2 && Environment.GetCommandLineArgs()[2]=="--bar"){
                                foreach(int height in new[]{600,450,340,225,800,768}){
                                    ClientSize=new Size(height==768?432:800,height);
                                    await Task.Delay(250);
                                    string shot=await core.ExecuteScriptAsync(@"(()=>{
                                      if(shop){shop.zoom=shop.travel=0;closeShop();}
                                      resize(); startPan(0,true);resize();
                                      const [s,g]=makeSurface(960,Math.round(320*innerHeight/innerWidth)*2);
                                      const copy=i=>g.drawImage(canvas,i%3*320,Math.floor(i/3)*s.height/2,320,s.height/2);
                                      for(let i=0;i<4;i++){c.setTransform(1,0,0,1,0,0);walkToBar([.38,.6,.82,1][i],0);copy(i)}
                                      transition=null;
                                      drawShop(0);copy(4);
                                      shop.zoom=shop.travel=1;drawShop(0);copy(5);
                                      shop.zoom=shop.travel=0;
                                      startPan(0,true,true);resize();
                                      renderTransition(panDuration*.32);
                                      renderTransition(panDuration);
                                      return s.toDataURL().split(',')[1];
                                    })()");
                                    File.WriteAllBytes(Path.Combine(Path.GetTempPath(),"PocketBar"+height+".png"),Convert.FromBase64String(shot.Trim('"')));
                                }
                            }
                            result=0;break;
                        }
                    }
                    Close();
                }catch(Exception ex){Fail(ex);}
            };
            core.Navigate(Url);
        }catch(Exception ex){Fail(ex);}
    }
    async Task CheckMouse(){
        if(checking)return;
        checking=true;
        bool found=await Task.Run(()=>{
            try{
                var info=new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"pnputil.exe"),"/enum-devices /connected /class Mouse /relations"){
                    CreateNoWindow=true,UseShellExecute=false,RedirectStandardOutput=true
                };
                using(var p=Process.Start(info)){
                    string devices=p.StandardOutput.ReadToEnd();
                    return Regex.IsMatch(devices,@"(?:^|\s)(USB|BTHENUM|BTHLEDEVICE|BTHLE)\\",RegexOptions.IgnoreCase);
                }
            }catch{return false;}
        });
        checking=false;
        if(IsDisposed||web.IsDisposed||found==mouse)return;
        mouse=found;
        web.CoreWebView2.PostWebMessageAsString(found?"mouse":"pad");
    }
}
