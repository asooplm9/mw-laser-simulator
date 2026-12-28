// برگهٔ مشخصات فنی روی سایت
export function attachSpecsUI(document) {
  const btn = document.createElement('button');
  btn.className = 'btn'; btn.id = 'btnSpecs'; btn.textContent = 'مشخصات فنی';
  document.querySelector('.top-actions').appendChild(btn);

  const rows = [
    ['توان پرتو هر ایستگاه', '۱ مگاوات همدوس (CW)'],
    ['ایستگاه‌های مرکزی روی حلقهٔ دفاعی', '۱۳ ایستگاه'],
    ['ایستگاه‌های لیزری روی کوه‌های مرزی', '۴۰ ایستگاه در چهار طرف'],
    ['مراکز فرماندهی روی دامنهٔ کوه', '۴۰ مرکز منطقه‌ای + ۱ مرکز فرماندهی اصلی'],
    ['مراکز کنترل اصلی داخل دیوار', '۸ مرکز تخصصی'],
    ['نیروگاه‌های پیشرفته', '۱۲ نیروگاه روی زمین، چسب پای کوه در چهار طرف'],
    ['مجتمع ذخیره‌سازی انرژی', '۱۲ مجتمع، هر کدام ۸ کانتینر باتری (حدود ۴۰ مگاوات‌ساعت)'],
    ['ظرفیت کل ذخیره‌سازی', 'حدود ۴۸۰ مگاوات‌ساعت'],
    ['تونل‌های تأسیسات زیرزمینی', '۱۶ تونل مستحکم در چهار طرف'],
    ['تونل‌های پناه و نگهداری سامانه‌های کوهستان', '۸۴ دهانه: ۴۰ ایستگاه لیزری، ۴۰ مرکز فرماندهی دامنه و ۴ برج رادار'],
    ['سامانهٔ ریلی خودکار ایستگاه‌های کوهستان', 'ریل اختصاصی هر ایستگاه؛ ورود خودکار به تونل در تعمیر یا اضطرار و خروج برای مقابله'],
    ['پدافند نقطه‌ای', '۲۴ سامانه ضدهوایی کنار نیروگاه‌ها + ۱۶ سامانه کنار تونل‌ها'],
    ['رادار بلندبرد و برج دیدبانی', '۴ برج روی کوه‌ها در چهار طرف'],
    ['پناهگاه و آشیانه زیرزمینی', '۸ دهانهٔ بزرگ بتنی روی دامنه‌ها'],
    ['خطوط انتقال برق', '۱۲ دکل با خطوط حلقه‌ای و ۴ خط ورودی به مرکز فرماندهی'],
    ['جاده‌های دسترسی', 'جادهٔ حلقه‌ای پیرامونی + ۴ جادهٔ اصلی از دیوار مرکزی'],
    ['ارتباط کوه به مرکز فرماندهی', '۴۰ رشتهٔ باریک نوری از دکل مرکز فرماندهی به ایستگاه‌های کوه'],
    ['روش شناسایی', 'ادغام رادار، ماهواره و حسگر نوری'],
    ['سند مرجع', 'CB-1MW-1405-001 · تاریخ ۱ دی ۱۴۰۵'],
  ];
  const overlay = document.createElement('div');
  overlay.id = 'specsModal'; overlay.className = 'overlay hidden';
  overlay.innerHTML = '<div class="card wide">' +
    '<div class="eyebrow">مشخصات فنی سامانه</div>' +
    '<h2>سامانهٔ لیزری همدوس ۱ مگاواتی</h2>' +
    '<div style="font-size:13px;line-height:2;color:#cfe6fa">' +
    rows.map(r => '<div style="display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(120,170,210,.18);padding:4px 0"><span class="muted">' + r[0] + '</span><b style="text-align:left">' + r[1] + '</b></div>').join('') +
    '</div>' +
    '<p class="muted" style="margin-top:10px">عددها نمایشی‌اند و برای نشان دادن ساختار سامانه آورده شده‌اند.</p>' +
    '<button id="btnSpecsClose" class="btn primary" style="margin-top:10px">بستن</button>' +
    '</div>';
  document.body.appendChild(overlay);
  btn.onclick = () => overlay.classList.remove('hidden');
  document.getElementById('btnSpecsClose').onclick = () => overlay.classList.add('hidden');
  return { rows: rows.length };
}
