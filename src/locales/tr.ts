import type { Locale } from './types';

export const tr: Locale = {
  reject: [
    'Tümünü reddet', 'Hepsini reddet', 'Tüm çerezleri reddet', 'Çerezleri reddet',
    'İsteğe bağlı çerezleri reddet', 'İsteğe bağlı çerezleri devre dışı bırak', 'Zorunlu olmayan çerezleri reddet',
    'Yalnızca gerekli çerezler', 'Sadece gerekli çerezler',
    'Yalnızca zorunlu çerezler', 'Sadece zorunlu çerezler',
    'Yalnızca gerekli çerezlere izin ver', 'Sadece gerekli çerezlere izin ver',
    'Yalnızca zorunlu çerezlere izin ver', 'Sadece zorunlu çerezlere izin ver',
    'Yalnızca gerekli çerezleri kabul et', 'Sadece gerekli çerezleri kabul et',
    'İsteğe bağlı olanları reddet', 'Yalnızca gerekli olanlar', 'Yalnızca temel çerezleri kabul et',
  ],
  platformReject: ['Reddet', 'Kabul etme', 'Kabul etmiyorum'],
  manage: [
    'Seçenekleri yönetin', 'Seçenekleri yönet', 'Tercihleri yönet', 'Tercihleri yönetin',
    'Çerez ayarları', 'Çerez ayarlarına git', 'Tercihler', 'Çerez tercihleri',
  ],
  platformManage: ['Özelleştir', 'Kişiselleştir', 'Tercihleri görüntüle', 'Daha fazla bilgi edin ve özelleştir', 'Ayarlar veya reddet'],
  moreOptions: ['Daha fazla seçenek', 'Diğer seçenekler'],
  save: [
    'Tercihleri kaydet', 'Tercihlerimi kaydet', 'Ayarları kaydet', 'Seçimleri onayla',
    'Seçimlerimi onayla', 'Seçenekleri onayla', 'Seçenekleri onaylayın', 'Kaydet ve çık',
    'Seçimimi kaydet', 'Seçimlerimi kaydet', 'Seçili çerezlere izin ver', 'Seçilen çerezlere izin ver',
    'Kaydet ve devam et',
  ],
  dismiss: ['Daha sonra', 'Şimdi değil', 'Hayır teşekkürler', 'Bildirimleri reddet'],

  cookie: /\bcerez\w*\b/,
  notification: /bildirim/,
  permission: /izin|abone/,

  optOut: /itiraz|satma|paylasma/,
  nonEssential: /\b(zorunlu|gerekli) (olmayan|degil)/,
  necessary: /\b(zorunlu|gerekli)\b/,
  optional: /reklam|kisisellestir|analitik|analiz|istatistik|pazarlama|performans|islevsel|mesru menfaat|konum|deneyim|olcum/,
};
