// 超级大作发售提醒：内置大作表(日期以发行商公布为准,可能延期) + 自填游戏自动查Steam发售日
// 自填: 插件参数填游戏名分号分隔,脚本去Steam商店搜,解析发售日,前7天/当天提醒。只公布年份的查到时提醒一次。
var GAMES=[{"name": "Stranger Than Heaven（如龙新作）", "date": "2027-01-15", "platform": "PS5/Xbox/PC"}, {"name": "Ananta 无限大", "date": "2027-01-15", "platform": "PS5/PC/手机"}, {"name": "弹丸论破2x2", "date": "2027-01-14", "platform": "多平台"}, {"name": "泰坦之旅2", "date": "2027-01-19", "platform": "PS5/Xbox/PC"}, {"name": "极限竞速地平线6 PS5版", "date": "2027-01-26", "platform": "PS5"}, {"name": "Metroid Ravenous", "date": "2027-01-28", "platform": "Switch2"}, {"name": "直到黎明2", "date": "2027-01-28", "platform": "PS5"}, {"name": "Witchbrook", "date": "2027-01-28", "platform": "多平台"}, {"name": "战锤40K黑暗异端", "date": "2027-01-28", "platform": "PS5/Xbox/PC"}, {"name": "海岛大亨7", "date": "2027-01-28", "platform": "多平台"}, {"name": "地铁2039", "date": "2027-02-04", "platform": "PS5/Xbox/PC"}, {"name": "古墓丽影亚特兰蒂斯遗产", "date": "2027-02-12", "platform": "多平台"}, {"name": "女神异闻录4 Revival", "date": "2027-02-18", "platform": "PS5/Xbox/PC"}, {"name": "神鬼寓言 Fable", "date": "2027-02-23", "platform": "Xbox/PC/PS5"}, {"name": "最终幻想14 Evercold", "date": "2027-02-23", "platform": "多平台"}, {"name": "腐烂国度3抢先", "date": "2027-03-02", "platform": "PC"}, {"name": "星之卡比新作", "date": "2027-03-04", "platform": "Switch2"}, {"name": "卧龙2", "date": "2027-03-04", "platform": "多平台"}, {"name": "The Duskbloods 血之黄昏", "date": "2027-03-18", "platform": "Switch2"}, {"name": "007 First Light Switch2版", "date": "2027-03-18", "platform": "Switch2"}, {"name": "小龙斯派罗新作", "date": "2027-04-02", "platform": "多平台"}, {"name": "Exodus", "date": "2027-04-07", "platform": "PS5/Xbox/PC"}, {"name": "最终幻想7 Revelation", "date": "2027-04-08", "platform": "多平台"}, {"name": "洛克人 Dual Override", "date": "2027-04-23", "platform": "多平台"}, {"name": "不义联盟3", "date": "2027-04-27", "platform": "多平台"}, {"name": "堕落之主2", "date": "2027-04-29", "platform": "多平台"}, {"name": "战神 Laufey", "date": "2027-05-20", "platform": "PS5"}, {"name": "仙剑奇侠传新作", "date": "2027-05-28", "platform": "PC/PS5"}, {"name": "Squadron 42", "date": "2027-06-30", "platform": "PC"}, {"name": "昭和米国物语", "date": "2027-10-28", "platform": "PC/PS5"}];
var arg=(typeof $argument!=="undefined"&&$argument)?String($argument):"";
var MAP={"巫师4":"The Witcher 4","王国之心4":"Kingdom Hearts IV","生化危机":"Resident Evil","宝可梦":"Pokemon","女神异闻录6":"Persona 6","漫威金刚狼":"Marvel Wolverine","星际异端":"Intergalactic","腐烂国度3":"State of Decay 3","与狼同行2":"The Wolf Among Us 2","忍者神龟":"TMNT The Last Ronin","漫威1943":"Marvel 1943","钢铁侠":"Marvel Iron Man","时钟塔":"Clockwork Revolution","装甲核心":"Armored Core","武装突袭4":"Arma 4"};
function today0(){var d=new Date();d.setHours(0,0,0,0);return d}
function check(name,dateStr,plat){
  if(!dateStr)return;
  var d=new Date(dateStr+"T00:00:00"); if(isNaN(d))return;
  var days=Math.round((d-today0())/86400000);
  var key="big_"+name+"_"+dateStr+"_"+days;
  if((days===7||days===0)&&!$persistentStore.read(key)){
    $persistentStore.write("1",key);
    $notification.post(days===7?"🔥 大作7天后发售":"🔥 大作今天发售",name,dateStr+(plat?" · "+plat:""));
  }
}
GAMES.forEach(function(g){check(g.name,g.date,g.platform)});
var names=arg.split(/[;；]/).map(function(s){return s.trim()}).filter(Boolean).slice(0,10);
if(!names.length){$done()}
else{
  var pending=names.length;
  function fin(){if(--pending<=0)$done()}
  names.forEach(function(raw){
    var q=raw; Object.keys(MAP).sort(function(a,b){return b.length-a.length}).forEach(function(k){if(q.indexOf(k)>=0)q=q.replace(k,MAP[k])});
    var url="https://store.steampowered.com/api/storesearch/?term="+encodeURIComponent(q)+"&l=schinese&cc=CN";
    $httpClient.get({url:url,timeout:15000},function(e,r,data){
      try{
        var items=JSON.parse(data).items||[];
        if(!items.length){fin();return}
        var id=items[0].id, title=items[0].name||raw;
        $httpClient.get({url:"https://store.steampowered.com/api/appdetails?appids="+id+"&l=schinese&cc=CN",timeout:15000},function(e2,r2,d2){
          try{
            var info=JSON.parse(d2)[id].data, rd=(info.release_date||{}).date||"";
            var m=rd.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/)||rd.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\s+(\d{4})/i)||rd.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);
            var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
            if(m){
              var y,mo,da;
              if(m[2]&&MON[String(m[2]).slice(0,3).toLowerCase()]){da=+m[1];mo=MON[String(m[2]).slice(0,3).toLowerCase()];y=+m[3]}
              else if(MON[String(m[1]).slice(0,3).toLowerCase()]){mo=MON[String(m[1]).slice(0,3).toLowerCase()];da=+m[2];y=+m[3]}
              else{y=+m[1];mo=+m[2];da=+m[3]}
              var ds=y+"-"+("0"+mo).slice(-2)+"-"+("0"+da).slice(-2);
              check(title,ds,"Steam");
              var days=Math.round((new Date(ds+"T00:00:00")-today0())/86400000);
              var fk="big_found_"+title+"_"+ds;
              if(days>7&&!$persistentStore.read(fk)){$persistentStore.write("1",fk);$notification.post("🎮 已盯上发售日",title,ds+" 发售，前7天和当天提醒你")}
            }else if(rd){
              var yk="big_window_"+title+"_"+rd;
              if(!$persistentStore.read(yk)){$persistentStore.write("1",yk);$notification.post("🎮 发售窗口已公布",title,rd+"（具体日期未定，公布后自动提醒）")}
            }
          }catch(err){}
          fin();
        });
      }catch(err){fin()}
    });
  });
}
