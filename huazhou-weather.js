// 每日天气 v4：08:00 今日天气，21:00 明日天气+保暖提醒。城市参数可改（插件 [Argument]），无参数回退化州。
// mode 参数：today=今日（默认），tomorrow=明日。主接口 Open-Meteo(https,经纬度)，失败切 sojson(http,城市代码)。免 key。
(function () {
  var args = {};
  try {
    if (typeof $argument === "object" && $argument) args = $argument;
    else if (typeof $argument === "string" && $argument) {
      try { args = JSON.parse($argument); }
      catch (e) {
        $argument.split("&").forEach(function (kv) {
          var p = kv.split("=");
          if (p[0]) args[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
        });
      }
    }
  } catch (e) {}
  var cityName = (args.cityName || "化州") + "";
  var cityCode = (args.cityCode || "101282003") + "";
  var lat = parseFloat(args.lat); if (isNaN(lat)) lat = 21.66;
  var lon = parseFloat(args.lon); if (isNaN(lon)) lon = 110.63;
  var scriptName = "";
  try { if (typeof $script !== "undefined" && $script && $script.name) scriptName = $script.name + ""; } catch (e) {}
  var tomorrow = (args.mode + "") === "tomorrow" || scriptName.indexOf("明日") >= 0;
  var idx = tomorrow ? 1 : 0;
  var title = cityName + (tomorrow ? "明日天气" : "今日天气");
  var done = false;
  function finish(sub, body) {
    if (done) return; done = true;
    $notification.post(title, sub, body);
    $done();
  }
  // 明日提醒文案：按最低温/降温/下雨拼一句关心话
  function advice(low, high, todayLow, todayHigh, type, rainProb) {
    var tips = [];
    if (!isNaN(todayHigh) && !isNaN(high) && todayHigh - high >= 5) tips.push("明天降温" + Math.round(todayHigh - high) + "℃，注意保暖，记得添衣");
    else if (!isNaN(low) && low <= 12) tips.push("明天挺冷的，注意保暖，厚外套穿上");
    else if (!isNaN(low) && low <= 18) tips.push("明早偏凉，注意保暖，别穿太薄");
    else if (!isNaN(high) && high >= 33) tips.push("明天很热，注意防晒多喝水");
    if (/雨/.test(type || "") || (rainProb != null && rainProb >= 50)) tips.push("可能下雨，出门记得带伞");
    if (!tips.length) tips.push("天气不错，早点休息，明天见");
    return tips.join("；") + "。";
  }
  function num(s) { var m = (s || "").match(/-?\d+/); return m ? parseInt(m[0], 10) : NaN; }
  function fromSojson() {
    $httpClient.get({ url: "http://t.weather.sojson.com/api/weather/city/" + cityCode, timeout: 15000 }, function (error, response, data) {
      if (!error && data) {
        try {
          var j = JSON.parse(data), d = j.data || {}, fc = d.forecast || [], f = fc[idx] || {};
          if (f.type) {
            var sub = f.type + " " + (f.low || "").replace("低温 ", "") + " ~ " + (f.high || "").replace("高温 ", "");
            var body;
            if (tomorrow) {
              var t0 = fc[0] || {};
              body = advice(num(f.low), num(f.high), num(t0.low), num(t0.high), f.type, null);
              if (f.fx || f.fl) body += "\n" + (f.fx || "") + (f.fl || "");
              if (f.notice) body += "\n" + f.notice;
            } else {
              var parts = [];
              if (d.wendu) parts.push("现在 " + d.wendu + "℃");
              if (d.shidu) parts.push("湿度 " + d.shidu);
              if (f.fx || f.fl) parts.push((f.fx || "") + (f.fl || ""));
              if (d.quality) parts.push("空气" + d.quality);
              body = parts.join(" · ");
              if (f.notice) body += "\n" + f.notice;
            }
            finish(sub, body);
            return;
          }
        } catch (e) {}
      }
      finish("天气数据没拉到", tomorrow ? "两个接口都没响应，明早8点会再报今日天气。" : "两个接口都没响应，今晚9点会再报明日天气。");
    });
  }
  function fromOpenMeteo() {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FShanghai&forecast_days=3";
    $httpClient.get({ url: url, timeout: 15000 }, function (error, response, data) {
      if (!error && data) {
        try {
          var j = JSON.parse(data), c = j.current || {}, dy = j.daily || {};
          var codes = {0:"晴",1:"晴间多云",2:"多云",3:"阴",45:"雾",48:"雾",51:"小毛毛雨",53:"毛毛雨",55:"大毛毛雨",61:"小雨",63:"中雨",65:"大雨",80:"阵雨",81:"阵雨",82:"暴雨",95:"雷阵雨"};
          var type = codes[dy.weather_code && dy.weather_code[idx]] || (tomorrow ? "天气" : codes[c.weather_code]) || "天气";
          var low = Math.round(dy.temperature_2m_min[idx]), high = Math.round(dy.temperature_2m_max[idx]);
          var sub = type + " " + low + "℃ ~ " + high + "℃";
          var body;
          if (tomorrow) {
            var rainProb = dy.precipitation_probability_max ? dy.precipitation_probability_max[idx] : null;
            body = advice(low, high, Math.round(dy.temperature_2m_min[0]), Math.round(dy.temperature_2m_max[0]), type, rainProb);
            var extra = [];
            if (rainProb != null) extra.push("降雨概率 " + rainProb + "%");
            if (dy.wind_speed_10m_max && dy.wind_speed_10m_max[idx] != null) extra.push("最大风速 " + Math.round(dy.wind_speed_10m_max[idx]) + "km/h");
            if (extra.length) body += "\n" + extra.join(" · ");
          } else {
            body = "现在 " + Math.round(c.temperature_2m) + "℃ · 湿度 " + c.relative_humidity_2m + "% · 风速 " + Math.round(c.wind_speed_10m) + "km/h";
          }
          finish(sub, body);
          return;
        } catch (e) {}
      }
      console.log("open-meteo failed, fallback sojson");
      fromSojson();
    });
  }
  fromOpenMeteo();
})();
