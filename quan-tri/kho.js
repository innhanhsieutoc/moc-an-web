'use strict';
// Nơi lưu: mỗi lần bấm Lưu là một commit trên GitHub, nên luôn xem lại và khôi phục được.
const CAU_HINH={chu:'innhanhsieutoc',kho:'moc-an-web',nhanh:'main',file:'data/noi-dung.json'};
const saoChep=o=>JSON.parse(JSON.stringify(o));
class LoiKho extends Error{constructor(m,ma){super(m);this.ma=ma}}

class KhoGitHub{
  constructor(token,ten){this.t=token;this.ten=ten;this.goc=`/repos/${CAU_HINH.chu}/${CAU_HINH.kho}`}
  async api(duong,{pp='GET',than,tho}={}){
    let r;
    try{
      r=await fetch('https://api.github.com'+this.goc+duong,{method:pp,cache:'no-store',
        headers:{Authorization:'Bearer '+this.t,Accept:tho?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(than?{'Content-Type':'application/json'}:{})},
        body:than?JSON.stringify(than):undefined});
    }catch(e){throw new LoiKho('Không kết nối được tới GitHub. Kiểm tra mạng rồi thử lại.',0)}
    if(!r.ok){
      const m={401:'Mã truy cập sai hoặc đã hết hạn. Hãy đăng nhập lại bằng mã mới.',403:'Mã truy cập chưa có quyền ghi vào kho web (cần quyền Contents: Read and write), hoặc GitHub đang tạm giới hạn lượt gọi.',404:'Mã truy cập này không mở được kho web. Khi tạo mã, hãy chọn đúng kho '+CAU_HINH.kho+'.',413:'File quá lớn.'}[r.status];
      throw new LoiKho(m||`GitHub báo lỗi ${r.status}. Hãy thử lại sau ít phút.`,r.status);
    }
    return tho?r.text():r.json();
  }
  // Tạo thử một blob rời: không đổi gì trên web, chỉ để biết mã có quyền ghi
  async kiemTra(){await this.api('/git/blobs',{pp:'POST',than:{content:'kiem tra quyen',encoding:'utf-8'}})}
  async dau(){return (await this.api('/git/ref/heads/'+CAU_HINH.nhanh)).object.sha}
  async docTai(sha){return JSON.parse(await this.api(`/contents/${CAU_HINH.file}?ref=${sha}`,{tho:true}))}
  async doc(){return this.docTai(await this.dau())}
  // sua(D) chạy trên bản mới nhất, nên hai người cùng sửa không ghi đè lên nhau
  async luu({loi,sua,files=[],xoa=[]}){
    const cay=[];
    for(const f of files){const b=await this.api('/git/blobs',{pp:'POST',than:{content:f.b64,encoding:'base64'}});cay.push({path:f.path,mode:'100644',type:'blob',sha:b.sha})}
    for(const p of xoa)cay.push({path:p,mode:'100644',type:'blob',sha:null});
    for(let lan=0;;lan++){
      const sha=await this.dau(),goc=(await this.api('/git/commits/'+sha)).tree.sha,D=await this.docTai(sha);
      sua(D);
      const tree=await this.api('/git/trees',{pp:'POST',than:{base_tree:goc,tree:[...cay,{path:CAU_HINH.file,mode:'100644',type:'blob',content:JSON.stringify(D,null,1)+'\n'}]}});
      const c=await this.api('/git/commits',{pp:'POST',than:{message:`${loi} (${this.ten})`,tree:tree.sha,parents:[sha]}});
      try{await this.api('/git/refs/heads/'+CAU_HINH.nhanh,{pp:'PATCH',than:{sha:c.sha,force:false}});return D}
      catch(e){if((e.ma===422||e.ma===409)&&lan<3)continue;throw e}
    }
  }
  async lichSu(){return (await this.api(`/commits?sha=${CAU_HINH.nhanh}&path=${CAU_HINH.file}&per_page=30`)).map(c=>({sha:c.sha,loi:c.commit.message.split('\n')[0],luc:c.commit.committer.date}))}
  async dsAnh(){return (await this.api(`/git/trees/${await this.dau()}?recursive=1`)).tree.filter(x=>x.type==='blob'&&/^p\/.+\.(jpe?g|png|webp)$/i.test(x.path)).map(x=>x.path)}
}

// Bản dùng thử: chạy y như thật nhưng chỉ giữ trong trình duyệt, tải lại trang là mất
class KhoThu{
  constructor(goc){this.goc=goc;this.thu=true;this.ten='Dùng thử';this.ls=[]}
  async kiemTra(){}
  async doc(){
    if(!this.D){const r=await fetch(this.goc+CAU_HINH.file,{cache:'no-cache'});if(!r.ok)throw new LoiKho('Không đọc được dữ liệu web.');this.D=await r.json();this.anh=new Set(JSON.stringify(this.D).match(/p\/[\w.-]+\.(?:jpe?g|png|webp)/g)||[]);this.ghi('Bản ban đầu')}
    return saoChep(this.D);
  }
  ghi(loi){this.ls.unshift({sha:String(this.ls.length),loi,luc:new Date().toISOString(),D:saoChep(this.D)})}
  async luu({loi,sua,files=[],xoa=[]}){const D=saoChep(this.D);sua(D);this.D=D;files.forEach(f=>/^p\//.test(f.path)&&this.anh.add(f.path));xoa.forEach(p=>this.anh.delete(p));this.ghi(loi);return saoChep(D)}
  async lichSu(){return this.ls}
  async docTai(sha){return saoChep(this.ls.find(x=>x.sha===sha).D)}
  async dsAnh(){return [...this.anh]}
}
