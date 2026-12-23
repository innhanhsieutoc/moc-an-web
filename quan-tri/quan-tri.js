'use strict';
const GOC=document.documentElement.dataset.goc??'../', WEB=document.documentElement.dataset.web||GOC+'index.html', CHI_THU=document.documentElement.hasAttribute('data-thu');
const $=(q,g=document)=>g.querySelector(q), $$=(q,g=document)=>[...g.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const khongDau=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const tenDuong=s=>khongDau(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'')||'muc';
const ngayVN=s=>s?s.split('-').reverse().join('/'):'';
const homNay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
const khoa=x=>x.id||x.s, ten=x=>x.n||x.t||x.q;
const nho={doc(k){try{return localStorage.getItem(k)||sessionStorage.getItem(k)}catch(e){return null}},
  ghi(k,v,lau){try{(lau?localStorage:sessionStorage).setItem(k,v)}catch(e){}},xoa(k){try{localStorage.removeItem(k);sessionStorage.removeItem(k)}catch(e){}}};

let kho=null,D=null;            // nơi lưu và dữ liệu đang xem
const fileMoi=new Map();        // đường dẫn -> {url,b64}: ảnh, video vừa chọn, chưa có trên web
let phieu=null;                 // biểu mẫu đang mở {loai,goc,m,moi,ban}

/* ---------- Các loại nội dung ---------- */
const HINH={flyer:'Tờ rơi',catalogue:'Catalogue',brochure:'Tờ gấp',book:'Sổ lò xo',notebook:'Notebook',hardbook:'Sổ bìa cứng',folder:'Folder',namecard:'Danh thiếp',invite:'Thiệp mời',menu:'Menu',envelope:'Bao thư',letter:'Giấy tiêu đề',form:'Biểu mẫu',voucher:'Phiếu quà tặng',cert:'Bằng khen',box:'Hộp giấy',hardbox:'Hộp cứng',bag:'Túi giấy',tag:'Tag treo',desk:'Lịch để bàn',wall:'Lịch treo',lixi:'Bao lì xì',label:'Tem nhãn',decal:'Decal',kraft:'Tem kraft',lam:'Bồi bìa',spiral:'Lò xo',mboi:'Máy bồi',robot:'Robot',conveyor:'Băng tải',binder:'Máy đóng cuốn'};
const NHOM={boi:'Bồi bìa, bồi lịch',so:'Đục lỗ, đóng lò xo, làm sổ'};
const O_HINH={f:'k',l:'Hình vẽ dùng khi chưa có ảnh',t:'chon',ds:()=>Object.entries(HINH)};
const O_AN=t=>({f:'an',l:t,t:'tich',nguoc:true});
const LOAI={
 'san-pham':{n:'Sản phẩm',mot:'sản phẩm',ds:'san_pham',moi:()=>({s:'',dm:loc.dm||D.danh_muc[0]?.s||'',n:'',d:'',ct:'',qc:[['Kích thước',''],['Chất liệu',''],['Số lượng','Nhận đơn lớn, đơn vừa và nhỏ'],['Giá','Liên hệ để nhận báo giá']],anh:[],mh:false,k:D.danh_muc.find(x=>x.s===(loc.dm||D.danh_muc[0]?.s))?.k||'flyer',vd:[],nb:0,an:false}),
  phu:x=>`${dmTen(x.dm)} · ${x.d}`,anh:x=>x.anh[0],web:x=>'sp-'+x.s,
  o:[{f:'n',l:'Tên sản phẩm',bb:1},{f:'dm',l:'Danh mục',t:'chon',ds:()=>D.danh_muc.map(x=>[x.s,x.n]),bb:1},
   {f:'d',l:'Mô tả ngắn',g:'Một câu, hiện trên thẻ sản phẩm.',r:1,bb:1},
   {f:'anh',l:'Ảnh sản phẩm',t:'anhs',r:1,g:'Ảnh đầu tiên là ảnh đại diện. Ảnh lớn được tự thu nhỏ để web tải nhanh.'},
   {f:'mh',l:'Đây là ảnh minh hoạ, chưa phải ảnh thật',t:'tich',r:1},
   {f:'ct',l:'Mô tả chi tiết',t:'dai',r:1,h:6},{f:'qc',l:'Quy cách',t:'bang',r:1},
   {f:'vd',l:'Video kèm theo',t:'nhieu',ds:()=>D.video.map(v=>[v.id,v.t]),r:1},
   {f:'nb',l:'Hiện ở mục Thế mạnh trên trang chủ',t:'thutu',ds:'san_pham'},O_AN('Hiện trên web'),O_HINH]},
 'danh-muc':{n:'Danh mục',mot:'danh mục',ds:'danh_muc',moi:()=>({s:'',n:'',d:'',k:'flyer',anh:'',an:false}),
  phu:x=>`${D.san_pham.filter(p=>p.dm===x.s).length} sản phẩm · ${x.d}`,anh:x=>x.anh||D.san_pham.find(p=>p.dm===x.s&&p.anh[0])?.anh[0],web:x=>'tm-'+x.s,
  o:[{f:'n',l:'Tên danh mục',bb:1},O_HINH,{f:'d',l:'Mô tả ngắn',r:1,bb:1},{f:'anh',l:'Ảnh đại diện',t:'anh',r:1,g:'Để trống thì lấy ảnh của sản phẩm đầu tiên.'},O_AN('Hiện trên web')]},
 'bai-viet':{n:'Bài viết',mot:'bài viết',ds:'bai_viet',dau:true,moi:()=>({s:'',t:'',c:'',d:'',k:'flyer',anh:'',nd:'',ngay:homNay(),an:false}),
  phu:x=>[x.ngay&&ngayVN(x.ngay),x.c,x.d].filter(Boolean).join(' · '),anh:x=>x.anh,web:x=>'bv-'+x.s,
  o:[{f:'t',l:'Tiêu đề',r:1,bb:1},{f:'c',l:'Chuyên mục',goiY:()=>[...new Set(D.bai_viet.map(b=>b.c))],bb:1},{f:'ngay',l:'Ngày đăng',t:'ngay'},
   {f:'d',l:'Tóm tắt',r:1,bb:1},{f:'anh',l:'Ảnh bìa',t:'anh',r:1},{f:'nd',l:'Nội dung',t:'dai',r:1,h:16,bb:1},O_AN('Hiện trên web'),O_HINH]},
 'khuyen-mai':{n:'Khuyến mãi',mot:'chương trình',ds:'khuyen_mai',dau:true,moi:()=>({s:'',t:'',nhan:'',d:'',nd:'',anh:'',tu:homNay(),den:'',sp:[],dai:true,an:false}),
  phu:x=>[x.den?`${ngayVN(x.tu)||'…'} – ${ngayVN(x.den)}`:x.tu?'Từ '+ngayVN(x.tu):'Không giới hạn ngày',x.d].join(' · '),anh:x=>x.anh,web:x=>'km-'+x.s,
  trangThai:x=>x.an?['Đang ẩn','x']:x.den&&x.den<homNay()?['Hết hạn','d']:x.tu&&x.tu>homNay()?['Sắp chạy','v']:['Đang chạy',''],
  kiem:m=>m.tu&&m.den&&m.den<m.tu?{den:'Ngày kết thúc phải sau ngày bắt đầu.'}:{},
  o:[{f:'t',l:'Tên chương trình',r:1,bb:1},{f:'nhan',l:'Nhãn ngắn',g:'Ví dụ: Giảm 10%. Để trống thì hiện chữ Khuyến mãi.'},{f:'d',l:'Tóm tắt',bb:1},
   {f:'tu',l:'Bắt đầu',t:'ngay'},{f:'den',l:'Kết thúc',t:'ngay',g:'Hết ngày này web tự gỡ. Để trống là không giới hạn.'},
   {f:'anh',l:'Ảnh hoặc banner',t:'anh',r:1},{f:'nd',l:'Nội dung và điều kiện',t:'dai',r:1,h:9},
   {f:'sp',l:'Sản phẩm áp dụng',t:'nhieu',ds:()=>D.san_pham.map(p=>[p.s,p.n]),r:1},{f:'dai',l:'Hiện dải thông báo đỏ ở đầu mọi trang',t:'tich'},O_AN('Hiện trên web')]},
 'video':{n:'Video xưởng',mot:'video',ds:'video',moi:()=>({id:'',t:'',g:'boi',d:'',src:'',poster:'',tc:0,an:false}),phu:x=>`${NHOM[x.g]} · ${x.d}`,anh:x=>x.poster,web:()=>'nang-luc',
  o:[{f:'t',l:'Tên video',r:1,bb:1},{f:'src',l:'File video',t:'video',r:1,bb:1,g:'File MP4, tối đa 30 MB. Ảnh bìa và thời lượng được lấy tự động.'},{f:'g',l:'Nhóm',t:'chon',ds:()=>Object.entries(NHOM)},{f:'tc',l:'Hiện trên trang chủ',t:'thutu',ds:'video'},O_AN('Hiện trên web')]},
 'khach-hang':{n:'Khách hàng',mot:'khách hàng',ds:'khach',moi:()=>({s:'',n:'',l:'',logo:'',an:false}),phu:x=>x.l+(x.logo?'':' · chưa có logo'),anh:x=>x.logo,web:()=>'trang-chu',
  o:[{f:'n',l:'Tên khách hàng',bb:1},{f:'l',l:'Ngành',goiY:()=>[...new Set(D.khach.map(b=>b.l))]},{f:'logo',l:'Logo',t:'anh',lg:1,r:1,g:'Để trống thì web hiện tên bằng chữ. Nên dùng PNG nền trong.'},O_AN('Hiện trên web')]},
 'hoi-dap':{n:'Hỏi đáp',mot:'câu hỏi',ds:'hoi_dap',moi:()=>({s:'',q:'',a:'',an:false}),phu:x=>x.a,web:()=>'trang-chu',
  o:[{f:'q',l:'Câu hỏi',r:1,bb:1},{f:'a',l:'Trả lời',t:'nhieudong',r:1,h:5,bb:1},O_AN('Hiện trên web')]}
};
const CAI_DAT=[['Liên hệ',[{f:'hotline',l:'Hotline kinh doanh',bb:1},{f:'hotline_ten',l:'Người phụ trách'},{f:'giao_nhan',l:'Hotline giao nhận'},{f:'zalo',l:'Số Zalo',bb:1},{f:'email',l:'Email',bb:1},{f:'gio',l:'Giờ làm việc'},{f:'nghi',l:'Ngày nghỉ'},{f:'van_phong',l:'Văn phòng',r:1},{f:'xuong',l:'Xưởng',r:1}]],
 ['Trang chủ',[{f:'bia_1',l:'Tiêu đề lớn',bb:1},{f:'bia_2',l:'Phần chữ đỏ của tiêu đề'},{f:'bia_mota',l:'Đoạn giới thiệu',t:'nhieudong',r:1,h:3},{f:'bia_y',l:'Các điểm nổi bật',t:'dongs',r:1,h:4,g:'Mỗi dòng là một ý.'},{f:'so_nam',l:'Số năm kinh nghiệm'},{f:'so_doi_tac',l:'Số đối tác doanh nghiệp'}]],
 ['Trang Giới thiệu',[{f:'gioi_thieu',l:'Nội dung giới thiệu',t:'dai',r:1,h:9}]]];
const loc={dm:'',q:''};
const dmTen=s=>D.danh_muc.find(x=>x.s===s)?.n||'Chưa có danh mục';
const ANH_LOI=p=>`https://raw.githubusercontent.com/${CAU_HINH.chu}/${CAU_HINH.kho}/${CAU_HINH.nhanh}/${p}`;
const nguon=p=>fileMoi.get(p)?.url||GOC+p;
const anhThe=p=>p?`<img src="${esc(nguon(p))}" data-p="${esc(p)}" alt="" loading="lazy">`:'<span class="kh"></span>';
// Ảnh mới lưu, web chưa kịp cập nhật: lấy tạm từ GitHub
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.p&&!i.dataset.lai&&!kho?.thu){i.dataset.lai=1;i.src=ANH_LOI(i.dataset.p)}},true);

/* ---------- Thông báo, hộp thoại ---------- */
function bao(t,loi){const d=document.createElement('div');d.textContent=t;if(loi)d.className='l';$('#tb').replaceChildren(d);setTimeout(()=>d.remove(),loi?9000:5000)}
function hop(html,to){const h=$('#hop');h.className=to?'to':'';h.innerHTML=html;h.showModal();return new Promise(r=>{h.onclose=()=>{r(h.returnValue);h.returnValue='';h.innerHTML=''};h.onclick=e=>{const b=e.target.closest('[data-dong]');if(b)h.close(b.dataset.dong)}})}
const hoi=(t,p,nut,xoa)=>hop(`<div class="cot"><h2>${esc(t)}</h2><p>${esc(p)}</p><div class="hang"><button class="nut ${xoa?'xoa dam':'chinh'}" data-dong="ok">${esc(nut)}</button><button class="nut" data-dong="">Không</button></div></div>`).then(v=>v==='ok');

/* ---------- Đăng nhập ---------- */
function trangVao(loi){
  const tao=`https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Quản trị web Mộc Ấn')}&target_name=${CAU_HINH.chu}&expires_in=366&contents=write`;
  $('#goc').innerHTML=`<div class="vao cot"><h1>Quản trị web In Mộc Ấn</h1>
  <form class="the cot" id="fv"><div class="o"><label for="vt">Tên của bạn</label><input id="vt" autocomplete="name" value="${esc(nho.doc('ma_ten')||'')}" required><small>Ghi vào lịch sử thay đổi.</small></div>
  <div class="o"><label for="vm">Mã truy cập</label><input id="vm" type="password" autocomplete="current-password" placeholder="github_pat_…" required></div>
  <label class="tich"><input type="checkbox" id="vn"> Nhớ trên máy này</label>
  ${loi?`<p class="nhan d" role="alert">${esc(loi)}</p>`:''}
  <div class="hang"><button class="nut chinh">Đăng nhập</button><button type="button" class="nut" id="vthu">Dùng thử, không lưu</button></div></form>
  <details class="the"><summary>Lấy mã truy cập ở đâu?</summary><ol><li>Đăng nhập GitHub bằng tài khoản <b>${CAU_HINH.chu}</b>, rồi mở <a href="${esc(tao)}" target="_blank" rel="noopener">trang tạo mã</a>.</li><li>Ở <b>Repository access</b>, chọn <b>Only select repositories</b>, rồi chọn <b>${CAU_HINH.kho}</b>.</li><li>Ở <b>Permissions</b>, để <b>Contents</b> là <b>Read and write</b>. Không cần quyền nào khác.</li><li>Bấm <b>Generate token</b>, chép mã và dán vào ô ở trên.</li></ol><p class="mo nho" style="margin-top:12px">Mã này giống mật khẩu, đừng gửi qua tin nhắn. Mỗi nhân viên nên có một mã riêng để khi cần thì thu hồi mã của người đó.</p></details></div>`;
  $('#vthu').onclick=()=>vao(new KhoThu(GOC));
  $('#fv').onsubmit=async e=>{e.preventDefault();const b=$('#fv .chinh');b.disabled=true;b.textContent='Đang kiểm tra…';
    const t=$('#vm').value.trim(),n=$('#vt').value.trim(),lau=$('#vn').checked;
    if(!t||!n){trangVao('Hãy điền tên và mã truy cập.');return}
    const k=new KhoGitHub(t,n);
    try{await k.kiemTra();nho.xoa('ma_token');nho.ghi('ma_token',t,lau);nho.ghi('ma_ten',n,true);await vao(k)}catch(x){trangVao(x.message)}};
}
async function vao(k){
  $('#goc').innerHTML='<div class="vao quay">Đang tải nội dung…</div>';
  try{D=await k.doc();kho=k}catch(e){if(e.ma===401)nho.xoa('ma_token');trangVao(e.message);return}
  $('#goc').innerHTML=`<div class="dau"><b>Mộc Ấn</b><button id="mn" aria-expanded="false" aria-controls="ben">Menu</button></div><div class="khung"><nav class="ben" id="ben"></nav><main id="m"></main></div>`;
  $('#mn').onclick=()=>{const o=$('#ben').classList.toggle('mo');$('#mn').setAttribute('aria-expanded',o)};
  ve();
}
async function ra(){if(!await rung())return;nho.xoa('ma_token');kho=D=phieu=null;fileMoi.clear();history.replaceState(null,'',location.pathname+location.search);CHI_THU?vao(new KhoThu(GOC)):trangVao()}

/* ---------- Điều hướng ---------- */
const rung=async()=>!phieu?.ban||await hoi('Bỏ thay đổi chưa lưu?','Những gì vừa sửa ở mục này sẽ mất.','Bỏ thay đổi',true);
let hashCu=location.hash,boQua=false;
addEventListener('hashchange',async()=>{
  if(!kho)return;if(boQua){boQua=false;return}
  if(phieu?.ban){const moi=location.hash;boQua=true;location.hash=hashCu;if(!await rung())return;phieu=null;if(moi===hashCu)return;boQua=false;location.hash=moi;return}
  ve();
});
addEventListener('beforeunload',e=>{if(phieu?.ban)e.preventDefault()});
const di=h=>{phieu=null;if(location.hash===h)ve();else location.hash=h};
function ve(){
  hashCu=location.hash;phieu=null;
  const [,a='',b='']=location.hash.split('/').map(decodeURIComponent);
  const muc=[['','Tổng quan'],...Object.entries(LOAI).map(([k,l])=>[k,l.n,D[l.ds].length]),['anh','Thư viện ảnh'],['lich-su','Lịch sử thay đổi'],['cai-dat','Cài đặt web']];
  $('#ben').innerHTML=`<b class="ten">Quản trị Mộc Ấn</b>${muc.map(([k,n,s])=>`<a href="#/${k}" class="${k===a?'on':''}"${k===a?' aria-current="page"':''}>${n}${s!=null?`<span>${s}</span>`:''}</a>`).join('')}<div class="duoi"><a href="${esc(WEB)}" target="_blank" rel="noopener">Mở trang web</a>${CHI_THU?'':'<button id="ra">Đăng xuất</button>'}</div>`;
  if($('#ra'))$('#ra').onclick=ra;
  $('#ben').classList.remove('mo');$('#mn').setAttribute('aria-expanded','false');
  const L=LOAI[a];
  if(L&&b)bieuMau(a,b);else if(L)danhSach(a);else ({'anh':thuVien,'lich-su':lichSu,'cai-dat':caiDat}[a]||tongQuan)();
  scrollTo(0,0);
}
const thuBao=()=>kho.thu?'<p class="thu">Bạn đang dùng thử. Mọi thay đổi chỉ nằm trong trình duyệt này và mất khi tải lại trang.</p>':'';
const man=h=>{$('#m').innerHTML=thuBao()+`<div class="cot">${h}</div>`};

function tongQuan(){
  const mh=D.san_pham.filter(p=>p.mh||!p.anh.length).length,lg=D.khach.filter(k=>!k.logo).length,km=D.khuyen_mai.filter(x=>LOAI['khuyen-mai'].trangThai(x)[0]==='Đang chạy').length;
  const viec=[mh&&[`${mh} sản phẩm đang dùng ảnh minh hoạ`,'san-pham','Thay ảnh thật'],lg&&[`${lg} khách hàng chưa có logo`,'khach-hang','Thêm logo'],!km&&['Chưa có chương trình khuyến mãi nào đang chạy','khuyen-mai/moi','Tạo chương trình']].filter(Boolean);
  man(`<h1>Tổng quan</h1><div class="hang"><a class="nut chinh" href="#/san-pham/moi">Thêm sản phẩm</a><a class="nut" href="#/bai-viet/moi">Viết bài mới</a><a class="nut" href="#/khuyen-mai/moi">Tạo khuyến mãi</a></div>
  <div class="so">${['san-pham','danh-muc','bai-viet','khuyen-mai','video'].map(k=>`<a href="#/${k}"><b>${D[LOAI[k].ds].length}</b>${LOAI[k].n}</a>`).join('')}</div>
  ${viec.length?`<h2>Nên làm tiếp</h2><div class="ds">${viec.map(v=>`<div class="dong kanh"><span>${v[0]}</span><div class="hang"><a class="nut be" href="#/${v[1]}">${v[2]}</a></div></div>`).join('')}</div>`:''}
  <h2>Thay đổi gần đây</h2><div class="ds" id="gd"><p class="trong mo">Đang tải…</p></div>`);
  kho.lichSu().then(a=>{if($('#gd'))$('#gd').innerHTML=a.slice(0,5).map(c=>`<div class="dong kanh"><span>${esc(c.loi)}</span><span class="mo nho">${gio(c.luc)}</span></div>`).join('')||'<p class="trong mo">Chưa có thay đổi nào.</p>'}).catch(e=>{if($('#gd'))$('#gd').innerHTML=`<p class="trong mo">${esc(e.message)}</p>`});
}
const gio=t=>new Date(t).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});

/* ---------- Danh sách ---------- */
function danhSach(k){
  const L=LOAI[k],sp=k==='san-pham';if(!sp)loc.q='';
  man(`<div class="hang cach"><h1>${L.n}</h1><a class="nut chinh" href="#/${k}/moi">Thêm ${L.mot}</a></div>
  ${sp?`<div class="loc"><input type="search" id="tim" placeholder="Tìm theo tên" aria-label="Tìm sản phẩm" value="${esc(loc.q)}"><select id="ldm" aria-label="Lọc theo danh mục"><option value="">Tất cả danh mục</option>${D.danh_muc.map(d=>`<option value="${esc(d.s)}"${d.s===loc.dm?' selected':''}>${esc(d.n)}</option>`).join('')}</select></div>`:''}<div id="kq"></div>`);
  const hien=()=>{
    let a=D[L.ds];if(sp){if(loc.dm)a=a.filter(x=>x.dm===loc.dm);const q=khongDau(loc.q.trim());if(q)a=a.filter(x=>khongDau(x.n+' '+x.d).includes(q))}
    const xep=!sp||(loc.dm&&!loc.q.trim());
    $('#kq').innerHTML=!a.length?`<div class="ds trong"><p>${loc.q?'Không có sản phẩm nào khớp.':`Chưa có ${L.mot} nào.`}</p>${loc.q?'':`<a class="nut chinh" href="#/${k}/moi">Thêm ${L.mot}</a>`}</div>`
    :`${sp&&!xep?'<p class="mo nho" style="margin-bottom:8px">Chọn một danh mục để đổi thứ tự sản phẩm.</p>':''}<div class="ds">${a.map((x,i)=>{const id=esc(khoa(x)),tt=L.trangThai?L.trangThai(x):x.an?['Đang ẩn','x']:null,anh=L.anh;
      return `<div class="dong${anh?'':' kanh'}${x.an?' an':''}" data-id="${id}">${anh?anhThe(anh(x)):''}<div><a class="t" href="#/${k}/${encodeURIComponent(khoa(x))}">${esc(ten(x))}${tt?` <span class="nhan ${tt[1]}">${tt[0]}</span>`:''}</a><p>${esc(L.phu(x))}</p></div>
      <div class="hang">${xep&&a.length>1?`<button class="nut be" data-v="len" aria-label="Đưa ${esc(ten(x))} lên"${i?'':' disabled'}>↑</button><button class="nut be" data-v="xuong" aria-label="Đưa ${esc(ten(x))} xuống"${i<a.length-1?'':' disabled'}>↓</button>`:''}<button class="nut be" data-v="an">${x.an?'Hiện':'Ẩn'}</button><button class="nut be xoa" data-v="xoa">Xóa</button></div></div>`}).join('')}</div>`;
    $('#kq').onclick=async e=>{const b=e.target.closest('[data-v]');if(!b)return;const id=b.closest('[data-id]').dataset.id,v=b.dataset.v,x=D[L.ds].find(y=>khoa(y)===id);
      if(v==='xoa'){if(await xoaMuc(k,x))ve();return}
      if(v==='an'){if(await ghi(`${x.an?'Hiện':'Ẩn'} ${L.mot}: ${ten(x)}`,T=>{tim(T,L,id).an=!x.an},[],b))ve();return}
      const kia=a[a.indexOf(x)+(v==='len'?-1:1)];
      if(await ghi(`Đổi thứ tự ${L.mot}: ${ten(x)}`,T=>{const A=T[L.ds],i=A.findIndex(y=>khoa(y)===id),j=A.findIndex(y=>khoa(y)===khoa(kia));if(i<0||j<0)throw new Error('Danh sách vừa được người khác sửa. Hãy tải lại trang.');[A[i],A[j]]=[A[j],A[i]]},[],b))hien();
    };
  };
  if(sp){$('#tim').oninput=e=>{loc.q=e.target.value;hien()};$('#ldm').onchange=e=>{loc.dm=e.target.value;hien()}}
  hien();
}
const tim=(T,L,id)=>{const x=T[L.ds].find(y=>khoa(y)===id);if(!x)throw new Error('Mục này vừa bị người khác xóa. Hãy tải lại trang.');return x};
let dangGhi=false;
async function ghi(loi,sua,files=[],nut,xoa=[]){
  if(dangGhi)return false;dangGhi=true;
  const chu=nut?.textContent;if(nut){nut.disabled=true;if(nut.classList.contains('chinh'))nut.textContent='Đang lưu…'}
  try{D=await kho.luu({loi,sua,files,xoa});bao(kho.thu?'Đã lưu bản dùng thử.':'Đã lưu. Web cập nhật sau khoảng 1–2 phút.');return true}
  catch(e){bao(e.message,true);if(nut){nut.disabled=false;nut.textContent=chu}return false}
  finally{dangGhi=false}
}
async function xoaMuc(k,x){
  const L=LOAI[k],id=khoa(x);
  if(k==='danh-muc'){const n=D.san_pham.filter(p=>p.dm===id).length;if(n){await hop(`<div class="cot"><h2>Chưa xóa được danh mục này</h2><p>${esc(x.n)} còn ${n} sản phẩm. Hãy chuyển sang danh mục khác hoặc xóa các sản phẩm đó trước. Nếu chỉ muốn tạm cất, hãy bấm Ẩn.</p><div class="hang"><button class="nut chinh" data-dong="">Đã hiểu</button></div></div>`);return false}}
  if(!await hoi(`Xóa ${L.mot} này?`,`"${ten(x)}" sẽ biến mất khỏi web. Có thể lấy lại trong Lịch sử thay đổi.`,'Xóa',true))return false;
  return ghi(`Xóa ${L.mot}: ${ten(x)}`,T=>{
    if(k==='danh-muc'&&T.san_pham.some(p=>p.dm===id))throw new Error('Danh mục này vừa có thêm sản phẩm nên chưa xóa được.');
    T[L.ds]=T[L.ds].filter(y=>khoa(y)!==id);
    if(k==='san-pham')T.khuyen_mai.forEach(m=>{m.sp=m.sp.filter(s=>s!==id)});
    if(k==='video')T.san_pham.forEach(p=>{p.vd=p.vd.filter(s=>s!==id)});
  });
}

/* ---------- Biểu mẫu ---------- */
const oHTML=(o,m)=>{
  const v=m[o.f],id='o-'+o.f,lb=`<label for="${id}">${o.l}${o.bb?' *':''}</label>`,g=o.g?`<small>${o.g}</small>`:'';let x;
  if(o.t==='tich'||o.t==='thutu')return `<div class="o${o.r?' rong':''}" data-o="${o.f}"><label class="tich"><input type="checkbox" id="${id}"${(o.nguoc?!v:v)?' checked':''}> ${o.l}</label>${g}</div>`;
  if(o.t==='chon')x=`<select id="${id}">${o.ds().map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
  else if(o.t==='ngay')x=`<input type="date" id="${id}" value="${esc(v)}">`;
  else if(o.t==='nhieudong'||o.t==='dongs')x=`<textarea id="${id}" rows="${o.h}">${esc(o.t==='dongs'?(v||[]).join('\n'):v)}</textarea>`;
  else if(o.t==='dai')x=`<div class="cc">${[['h','Tiêu đề'],['b','Đậm'],['l','Gạch đầu dòng'],['a','Liên kết'],['i','Chèn ảnh']].map(([a,b])=>`<button type="button" class="nut be" data-cc="${a}">${b}</button>`).join('')}</div><textarea id="${id}" rows="${o.h}">${esc(v)}</textarea><small>Cách một dòng trống để sang đoạn mới.</small>`;
  else if(o.t==='anhs'||o.t==='anh'){const a=o.t==='anhs'?v:v?[v]:[];
    return `<div class="o rong" data-o="${o.f}"><span class="lb">${o.l}</span>${g}<div class="anhs">${a.map((p,i)=>`<div class="anh${o.lg?' lg':''}">${anhThe(p)}<div class="hang">${i?`<button type="button" data-anh="dau" data-i="${i}">Làm đại diện</button>`:''}<button type="button" data-anh="bo" data-i="${i}">Bỏ ảnh</button></div></div>`).join('')}</div>
     <div class="hang"><button type="button" class="nut" data-anh="tai">Tải ảnh lên</button><button type="button" class="nut" data-anh="kho">Chọn ảnh có sẵn</button><input type="file" accept="image/*" ${o.t==='anhs'?'multiple':''} hidden></div></div>`}
  else if(o.t==='video')return `<div class="o rong" data-o="${o.f}"><span class="lb">${o.l} *</span>${g}${v?`<div class="anhs"><div class="anh">${anhThe(m.poster)}<p>${esc(m.d)}</p></div></div>`:''}<div class="hang"><button type="button" class="nut" data-vd>${v?'Đổi video':'Tải video lên'}</button><input type="file" accept="video/mp4" hidden></div></div>`;
  else if(o.t==='bang')return `<div class="o rong" data-o="${o.f}"><span class="lb">${o.l}</span><div>${v.map((r,i)=>`<div class="qc"><input data-q="${i}" data-c="0" aria-label="Tên quy cách ${i+1}" value="${esc(r[0])}"><input data-q="${i}" data-c="1" aria-label="Nội dung quy cách ${i+1}" value="${esc(r[1])}"><button type="button" class="nut be" data-bo="${i}" aria-label="Bỏ dòng ${i+1}">×</button></div>`).join('')}</div><div><button type="button" class="nut be" data-them>Thêm dòng</button></div></div>`;
  else if(o.t==='nhieu')return `<div class="o rong" data-o="${o.f}"><span class="lb">${o.l}${v.length?` (${v.length})`:''}</span>${g}<div class="chon">${o.ds().map(([a,b])=>`<label class="tich"><input type="checkbox" data-n="${esc(a)}"${v.includes(a)?' checked':''}> ${esc(b)}</label>`).join('')||'<p class="mo">Chưa có mục nào.</p>'}</div></div>`;
  else x=`<input id="${id}" value="${esc(v)}"${o.goiY?` list="${id}-g"`:''}>${o.goiY?`<datalist id="${id}-g">${o.goiY().map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`:''}`;
  return `<div class="o${o.r?' rong':''}" data-o="${o.f}">${lb}${x}${g}</div>`;
};
// Gắn sự kiện cho cả biểu mẫu; m là bản nháp đang sửa
function ganO(khung,os,m){
  const ban=()=>{phieu.ban=true},veLai=o=>{const e=$(`[data-o="${o.f}"]`,khung);e.outerHTML=oHTML(o,m)};
  const oCua=e=>{const d=e.closest('[data-o]');return d&&os.find(o=>o.f===d.dataset.o)};
  khung.addEventListener('input',e=>{const o=oCua(e.target),t=e.target;if(!o||t.type==='file')return;ban();
    const d=t.closest('.o');d.classList.remove('loi');$('.bl',d)?.remove();
    if(o.t==='tich')m[o.f]=o.nguoc?!t.checked:t.checked;
    else if(o.t==='thutu')m[o.f]=t.checked?(m[o.f]||Math.max(0,...D[o.ds].map(x=>x[o.f]||0))+1):0;
    else if(o.t==='bang')m[o.f][+t.dataset.q][+t.dataset.c]=t.value;
    else if(o.t==='nhieu'){const s=new Set(m[o.f]);t.checked?s.add(t.dataset.n):s.delete(t.dataset.n);m[o.f]=[...s];$('.lb',d).textContent=o.l+(s.size?` (${s.size})`:'')}
    else if(o.t==='dongs')m[o.f]=t.value.split('\n').map(x=>x.trim()).filter(Boolean);
    else m[o.f]=t.value});
  khung.addEventListener('click',async e=>{const b=e.target.closest('button');const o=b&&oCua(b);if(!o)return;
    const them=ps=>{if(!ps.length)return;ban();if(o.t==='anhs'){m[o.f].push(...ps.filter(p=>!m[o.f].includes(p)));if(ps.some(p=>fileMoi.has(p))&&'mh' in m){m.mh=false;const c=$('#o-mh');if(c)c.checked=false}}else m[o.f]=ps[0];veLai(o)};
    if(b.dataset.anh==='tai')$('input[type=file]',b.parentNode).click();
    else if(b.dataset.anh==='kho'){const p=await chonAnh();if(p)them([p])}
    else if(b.dataset.anh==='bo'){ban();o.t==='anhs'?m[o.f].splice(+b.dataset.i,1):m[o.f]='';veLai(o)}
    else if(b.dataset.anh==='dau'){ban();m[o.f].unshift(...m[o.f].splice(+b.dataset.i,1));veLai(o)}
    else if('vd' in b.dataset)$('input[type=file]',b.parentNode).click();
    else if('them' in b.dataset){ban();m[o.f].push(['','']);veLai(o);$$(`[data-o="${o.f}"] [data-c="0"]`,khung).pop().focus()}
    else if(b.dataset.bo){ban();m[o.f].splice(+b.dataset.bo,1);veLai(o)}
    else if(b.dataset.cc)await chenChu(b.dataset.cc,o,m,ban)});
  khung.addEventListener('change',async e=>{const t=e.target,o=oCua(t);if(t.type!=='file'||!o||!t.files.length)return;
    const nut=$('button',t.parentNode);nut.disabled=true;nut.textContent='Đang xử lý…';
    const goc=tenDuong(m.n||m.t||'anh');
    try{
      if(o.t==='video'){const v=await xuLyVideo(t.files[0],goc);ban();Object.assign(m,v)}
      else for(const f of t.files){const p=await xuLyAnh(f,goc,o.lg);ban();if(o.t==='anhs')m[o.f].push(p);else m[o.f]=p;if('mh' in m){m.mh=false;const c=$('#o-mh');if(c)c.checked=false}}
    }catch(x){bao(x.message,true)}
    veLai(o)});
}
async function chenChu(l,o,m,ban){
  const a=$('#o-'+o.f),s=a.selectionStart,e=a.selectionEnd,v=a.value,c=v.slice(s,e);let t;
  const dau=x=>(s&&v[s-1]!=='\n'?'\n\n':'')+x;
  if(l==='h')t=dau('## '+(c||'Tiêu đề phần'))+'\n\n';
  if(l==='b')t=`**${c||'chữ đậm'}**`;
  if(l==='l')t=dau((c||'Ý thứ nhất').split('\n').map(x=>'- '+x).join('\n'));
  if(l==='a')t=`[${c||'chữ hiện ra'}](https://)`;
  if(l==='i'){const p=await chonAnh(true);if(!p)return;t=dau(`![${c||'Mô tả ảnh'}](${p})`)+'\n\n'}
  a.focus();a.setRangeText(t,s,e,'end');m[o.f]=a.value;ban();
}

/* ---------- Ảnh, video ---------- */
const b64=b=>new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.onerror=()=>x(new Error('Không đọc được file.'));f.readAsDataURL(b)});
const duoi=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
async function giu(path,blob){fileMoi.set(path,{url:URL.createObjectURL(blob),b64:await b64(blob)});return path}
const raBlob=(c,k,q)=>new Promise(r=>c.toBlob(r,k,q));
async function xuLyAnh(f,goc,logo){
  let i;const u=URL.createObjectURL(f);
  try{i=new Image();i.src=u;await i.decode()}catch(e){throw new Error(`Không mở được ảnh "${f.name}". Hãy dùng JPG, PNG hoặc WebP.`)}
  const max=logo?600:1600,t=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(i.naturalWidth*t));c.height=Math.max(1,Math.round(i.naturalHeight*t));
  const g=c.getContext('2d');if(!logo){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
  return giu(`p/${goc}-${duoi()}.${logo?'png':'jpg'}`,await raBlob(c,logo?'image/png':'image/jpeg',.84));
}
async function xuLyVideo(f,goc){
  if(f.type!=='video/mp4')throw new Error('Web cần file MP4. Hãy chuyển video sang MP4 rồi tải lại.');
  if(f.size>30*1048576)throw new Error(`Video nặng ${Math.round(f.size/1048576)} MB, tối đa 30 MB. Hãy cắt ngắn hoặc nén lại.`);
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(f);
  const cho=ev=>new Promise((r,x)=>{const h=setTimeout(()=>x(new Error('Trình duyệt không đọc được video này.')),20000);v.addEventListener(ev,()=>{clearTimeout(h);r()},{once:true});v.addEventListener('error',()=>{clearTimeout(h);x(new Error('Trình duyệt không đọc được video này. Hãy xuất lại MP4 (H.264).'))},{once:true})});
  await cho('loadeddata');const c1=cho('seeked');v.currentTime=Math.min(1,v.duration/2);await c1;
  const c=document.createElement('canvas'),t=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*t;c.height=v.videoHeight*t;c.getContext('2d').drawImage(v,0,0,c.width,c.height);
  const id=`${goc}-${duoi()}`,s=Math.round(v.duration);
  return {src:await giu(`v/${id}.mp4`,f),poster:await giu(`v/${id}.jpg`,await raBlob(c,'image/jpeg',.8)),d:`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
}
async function chonAnh(tai){
  let a;try{a=await kho.dsAnh()}catch(e){bao(e.message,true);return}
  const p=hop(`<div class="cot"><div class="hang cach"><h2>Chọn ảnh</h2><button class="nut" data-dong="">Đóng</button></div>${tai?'<div><button class="nut chinh" id="hta">Tải ảnh mới lên</button><input type="file" accept="image/*" id="htf" hidden></div>':''}<div class="luoi">${a.map(x=>`<button class="anh" data-dong="${esc(x)}">${anhThe(x)}<p>${esc(x.slice(2))}</p></button>`).join('')}</div></div>`,true);
  if(tai){$('#hta').onclick=()=>$('#htf').click();$('#htf').onchange=async e=>{try{$('#hop').close(await xuLyAnh(e.target.files[0],'bai-viet'))}catch(x){bao(x.message,true)}}}
  return p;
}
// Chỉ gửi những file mới thật sự được dùng trong nội dung
const fileDung=o=>{const s=JSON.stringify(o);return [...fileMoi].filter(([p,f])=>!f.xong&&s.includes(p)).map(([path,f])=>({path,b64:f.b64}))};
const daGui=fs=>fs.forEach(f=>{const x=fileMoi.get(f.path);x.xong=true;x.b64=null});

function xemTruoc(T,h){
  let s=JSON.stringify(T);for(const [p,f] of fileMoi)s=s.split(JSON.stringify(p).slice(1,-1)).join(f.url);
  window.MA_XEM_TRUOC=JSON.parse(s);
  hop(`<div class="cot"><div class="hang cach"><h2>Xem trước, chưa đăng lên web</h2><button class="nut" data-dong="">Đóng</button></div><iframe title="Xem trước trang web" src="${esc(WEB)}?xem-truoc=${Date.now()}#${esc(h)}"></iframe></div>`,true);
}
function kiemO(khung,os,m,them={}){
  const loi={...them};
  os.forEach(o=>{if(typeof m[o.f]==='string')m[o.f]=m[o.f].trim();if(o.bb&&!m[o.f])loi[o.f]=o.t==='video'?'Hãy tải video lên.':'Hãy điền ô này.'});
  $$('.bl',khung).forEach(x=>x.remove());$$('.loi',khung).forEach(x=>x.classList.remove('loi'));
  Object.entries(loi).forEach(([f,t])=>{const d=$(`[data-o="${f}"]`,khung);d.classList.add('loi');d.insertAdjacentHTML('beforeend',`<span class="bl" role="alert">${esc(t)}</span>`)});
  const d=$('.loi',khung);if(d){d.scrollIntoView({block:'center'});$('input,select,textarea',d)?.focus({preventScroll:true})}
  return !d;
}
let nhanBan=null;
function bieuMau(k,id){
  const L=LOAI[k],moi=id==='moi',x=moi?null:D[L.ds].find(y=>khoa(y)===id);
  if(!moi&&!x){man(`<h1>Không tìm thấy ${L.mot} này</h1><div><a class="nut" href="#/${k}">Về danh sách</a></div>`);return}
  if(moi&&k==='san-pham'&&!D.danh_muc.length){man('<h1>Cần có danh mục trước</h1><p>Mỗi sản phẩm nằm trong một danh mục.</p><div><a class="nut chinh" href="#/danh-muc/moi">Thêm danh mục</a></div>');return}
  const m=moi?(nhanBan||L.moi()):saoChep(x);phieu={ban:!!nhanBan};nhanBan=null;
  man(`<div><a href="#/${k}">← ${L.n}</a></div><h1>${moi?'Thêm '+L.mot:esc(ten(x))}</h1><form class="the bm" id="bm" novalidate>${L.o.map(o=>oHTML(o,m)).join('')}</form>
  <div class="thanh"><button class="nut chinh" id="luu">Lưu</button><button class="nut" id="xem">Xem trước</button>${!moi&&k==='san-pham'?'<button class="nut" id="nb">Nhân bản</button>':''}${moi?'':'<button class="nut xoa" id="xoa">Xóa</button>'}</div>`);
  const bm=$('#bm');ganO(bm,L.o,m);bm.onsubmit=e=>{e.preventDefault();$('#luu').click()};
  const chuan=()=>{const y=saoChep(m);if(y.qc)y.qc=y.qc.map(r=>r.map(c=>c.trim())).filter(r=>r[0]&&r[1]);return y};
  const chen=(T,y)=>{ // thêm mới: đặt tên đường dẫn không trùng
    const goc=tenDuong(ten(y)),co=new Set(T[L.ds].map(khoa));let s=goc,i=2;while(co.has(s)||s==='moi')s=goc+'-'+i++;
    if('id' in y)y.id=s;else y.s=s;L.dau?T[L.ds].unshift(y):T[L.ds].push(y);return s};
  $('#luu').onclick=async e=>{
    if(!kiemO(bm,L.o,m,L.kiem?.(m)))return;
    const y=chuan(),fs=fileDung(y),cu=JSON.stringify(x);
    const ok=await ghi(`${moi?'Thêm':'Sửa'} ${L.mot}: ${ten(y)}`,T=>{
      if(moi){chen(T,saoChep(y));return}
      const z=tim(T,L,id);if(JSON.stringify(z)!==cu)throw new Error('Người khác vừa sửa mục này. Hãy chép lại phần bạn viết, rồi tải lại trang để sửa trên bản mới.');
      T[L.ds][T[L.ds].indexOf(z)]=y},fs,e.target);
    if(ok){daGui(fs);di('#/'+k)}
  };
  $('#xem').onclick=()=>{const T=saoChep(D),y=chuan();y.an=false;if(k==='khuyen-mai'){y.tu='';y.den=''}let s=id;if(moi)s=chen(T,y);else T[L.ds][T[L.ds].findIndex(z=>khoa(z)===id)]=y;
    if(k==='san-pham'){const d=T.danh_muc.find(z=>z.s===y.dm);if(d)d.an=false}xemTruoc(T,L.web(y))};
  if($('#nb'))$('#nb').onclick=async()=>{if(!await rung())return;nhanBan={...saoChep(x),s:'',n:x.n+' (bản sao)',nb:0};phieu=null;location.hash='#/'+k+'/moi'};
  if($('#xoa'))$('#xoa').onclick=async()=>{if(await xoaMuc(k,x))di('#/'+k)};
}
function caiDat(){
  const m=saoChep(D.cai_dat),os=CAI_DAT.flatMap(n=>n[1]),cu=JSON.stringify(D.cai_dat);phieu={ban:false};
  man(`<h1>Cài đặt web</h1><div id="cd" class="cot">${CAI_DAT.map(([n,o])=>`<section class="the cot"><h2>${n}</h2><div class="bm">${o.map(x=>oHTML(x,m)).join('')}</div></section>`).join('')}</div><div class="thanh"><button class="nut chinh" id="luu">Lưu</button><button class="nut" id="xem">Xem trước</button></div>`);
  ganO($('#cd'),os,m);
  $('#luu').onclick=async e=>{if(!kiemO($('#cd'),os,m))return;const fs=fileDung(m);if(await ghi('Sửa cài đặt web',T=>{if(JSON.stringify(T.cai_dat)!==cu)throw new Error('Người khác vừa sửa cài đặt. Hãy tải lại trang rồi sửa lại.');T.cai_dat=m},fs,e.target)){daGui(fs);di('#/cai-dat')}};
  $('#xem').onclick=()=>xemTruoc({...saoChep(D),cai_dat:saoChep(m)},'trang-chu');
}

/* ---------- Thư viện ảnh, lịch sử ---------- */
async function thuVien(){
  man('<h1>Thư viện ảnh</h1><p class="mo">Ảnh đang dùng trên web thì không xóa được.</p><div id="tv" class="quay">Đang tải…</div>');
  let a;try{a=await kho.dsAnh()}catch(e){if($('#tv'))$('#tv').textContent=e.message;return}
  if(!$('#tv'))return;const s=JSON.stringify(D),d=a.map(p=>[p,s.includes(p)]).sort((x,y)=>x[1]-y[1]);
  $('#tv').className='luoi';$('#tv').innerHTML=d.map(([p,co])=>`<div class="anh">${anhThe(p)}<p>${esc(p.slice(2))}</p>${co?'<p><span class="nhan">Đang dùng</span></p>':`<div class="hang"><button data-x="${esc(p)}">Xóa ảnh</button></div>`}</div>`).join('')||'<p class="mo">Chưa có ảnh nào.</p>';
  $('#tv').onclick=async e=>{const p=e.target.dataset.x;if(!p||!await hoi('Xóa ảnh này?',`Ảnh "${p.slice(2)}" không dùng ở đâu trên web.`,'Xóa ảnh',true))return;
    if(await ghi('Xóa ảnh: '+p.slice(2),T=>{if(JSON.stringify(T).includes(p))throw new Error('Ảnh này vừa được dùng ở một mục khác.')},[],e.target,[p])){fileMoi.delete(p);thuVien()}};
}
async function lichSu(){
  man('<h1>Lịch sử thay đổi</h1><p class="mo">30 lần lưu gần nhất. Khôi phục sẽ đưa toàn bộ nội dung web về đúng thời điểm đó.</p><div id="ls" class="quay">Đang tải…</div>');
  let a;try{a=await kho.lichSu()}catch(e){if($('#ls'))$('#ls').textContent=e.message;return}
  if(!$('#ls'))return;$('#ls').className='ds';
  $('#ls').innerHTML=a.map((c,i)=>`<div class="dong kanh"><div><b>${esc(c.loi)}</b><p>${gio(c.luc)}</p></div><div class="hang">${i?`<button class="nut be" data-i="${i}">Khôi phục</button>`:'<span class="nhan">Bản hiện tại</span>'}</div></div>`).join('');
  $('#ls').onclick=async e=>{const b=e.target.closest('[data-i]');if(!b)return;const c=a[+b.dataset.i];
    if(!await hoi('Khôi phục bản này?',`Nội dung web sẽ trở về lúc ${gio(c.luc)}. Các thay đổi sau đó vẫn còn trong lịch sử để lấy lại.`,'Khôi phục'))return;
    try{const cu=await kho.docTai(c.sha);if(await ghi(`Khôi phục bản ${gio(c.luc)}`,T=>{Object.keys(T).forEach(k=>delete T[k]);Object.assign(T,cu)},[],b))ve()}catch(x){bao(x.message,true)}};
}

/* ---------- Bắt đầu ---------- */
if(CHI_THU)vao(new KhoThu(GOC));
else{const t=nho.doc('ma_token');t?vao(new KhoGitHub(t,nho.doc('ma_ten')||'Quản trị')):trangVao()}
