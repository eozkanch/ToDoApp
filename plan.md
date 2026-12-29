# ToDoApp 2.0: Yeniden Kurulum Planı (backend'siz)

Tarih: 29 Aralık 2026 · Durum: Taslak (henüz kod yazılmadı)

## 1. Amaç

Eski React uygulamasını sıfırdan, güncel bir yapıyla, hızlı ve kullanımı çok rahat bir görev yöneticisi olarak yeniden kurmak.

**Sunucu, veritabanı ve üyelik yok.** Tüm görevler kullanıcının kendi tarayıcısında saklanır. Uygulama statik dosyalardan oluşur.

## 2. Mevcut durum

| Konu | Şu an |
| --- | --- |
| Altyapı | Create React App (`react-scripts 5`), React 18, JavaScript |
| Arayüz | Bootstrap ve Material UI birlikte |
| Veri | MockAPI. `/todo` adresi 29.12.2026'da **404** döndü |
| Özellikler | Görev ekleme, tamamlama, yalnızca tamamlanan görevi silme |
| Eksikler | Düzenleme ve öncelik yok (README'de yazıyor ama kodda yok), yükleme ve hata durumu yok |

Taşınacak erişilebilir veri görünmüyor; temiz başlangıç yapılır.

## 3. Teknoloji seçimi

Sürümler 29.12.2026'da npm'den kontrol edildi.

| Katman | Seçim | Sürüm | Neden |
| --- | --- | --- | --- |
| Derleme | Vite | 8 | Sunucu gerekmediği için Next.js'e ihtiyaç yok |
| UI | React | 19.3 | |
| Dil | TypeScript (`strict`) | 7.1 | Sorun çıkarsa 6.x |
| Yönlendirme | React Router | 8 | |
| Yerel veritabanı | IndexedDB + Dexie | 4.4 | Bkz. 4 |
| Stil | Tailwind CSS + shadcn/ui | 4.3 | Bootstrap ve MUI kaldırılır |
| Doğrulama | Zod | 4 | Özellikle yedek dosyası içe aktarırken |
| Sıralama | fractional-indexing | 4 | |
| Sürükle bırak | dnd-kit (`core`, `sortable`) | 6 / 10 | Klavyeyle de çalışır |
| Animasyon | Motion | 15 | `prefers-reduced-motion` desteklenir |
| Çevrimdışı | vite-plugin-pwa | 2.0 | Kurulabilir uygulama |
| Diğer | cmdk, Sonner, i18next, lucide-react, date-fns | | |
| Test | Vitest, Playwright, axe | 5 / 1.66 | |
| Lint ve format | Biome | 2.6 | |
| Yayın | Vercel (statik) | | |

## 4. Veri saklama

### 4.1 Neden IndexedDB?

`localStorage` küçüktür (yaklaşık 5 MB), yalnızca metin tutar ve arayüzü bekletir. IndexedDB daha büyüktür, sorgulanabilir ve eşzamansızdır. Dexie kullanımını kolaylaştırır; `useLiveQuery` ile veri değişince ekran kendiliğinden güncellenir (diğer açık sekmeler dahil).

Tema ve dil gibi küçük ayarlar `localStorage`'da tutulur.

### 4.2 Sınırlar (kullanıcıya açıkça söylenir)

- Veriler **yalnızca o cihaz ve o tarayıcıda** durur. Telefon ile bilgisayar eşitlenmez.
- Tarayıcı verileri temizlenirse görevler **kalıcı olarak silinir**.
- Gizli pencerede eklenenler pencere kapanınca kaybolur.
- Safari, uzun süre ziyaret edilmeyen sitelerin verisini silebilir.
- Alan adı değişirse eski veriler yeni adreste görünmez.

### 4.3 Veri kaybına karşı önlemler

- `navigator.storage.persist()` ile kalıcı depolama istenir (tarayıcı reddedebilir).
- **Yedek al:** tüm veriler tek JSON dosyası olarak indirilir.
- **Yedekten yükle:** dosya Zod ile doğrulanır; "birleştir" veya "değiştir" seçilir. Değiştirmeden önce mevcut verinin yedeği indirilir.
- Uzun süre yedek alınmadıysa nazik bir hatırlatma gösterilir.
- Uygulamayı ana ekrana kurma önerilir.
- Kayıt başarısız olursa (kota dolu, depolama kapalı) açık bir uyarı gösterilir.

### 4.4 Veri modeli

```ts
interface Task {
  id: string;            // crypto.randomUUID()
  projectId?: string;
  parentId?: string;     // alt görev (tek seviye)
  title: string;
  note?: string;
  priority: 1 | 2 | 3 | 4;
  dueDate?: string;      // YYYY-MM-DD
  dueTime?: string;      // HH:mm
  tagIds: string[];
  position: string;      // kesirli sıralama anahtarı
  completedAt?: number;
  deletedAt?: number;    // geri alma için
  createdAt: number;
  updatedAt: number;
}

interface Project { id: string; name: string; color: string; position: string; }
interface Tag { id: string; name: string; }
```

Dexie indeksleri: `tasks: 'id, projectId, parentId, dueDate, completedAt, *tagIds'`, `projects: 'id, position'`, `tags: 'id, &name'`.

Şema sürümlenir (`db.version(n)`); yeni sürümde eski veriler yükseltilir ve bu yükseltme test edilir.

## 5. Ürün kapsamı

### 5.1 İlk sürüm (v1)

- Görev: ekle, yerinde düzenle, tamamla, sil, geri al
- Not, öncelik, son tarih ve saat, proje, etiket, alt görev
- Görünümler: Gelen Kutusu, Bugün, Yaklaşan, Proje, Etiket, Tamamlananlar
- Arama ve filtreleme
- Sürükle bırak ile sıralama
- Açık, koyu ve sistem teması
- Türkçe ve İngilizce
- Çevrimdışı çalışma ve cihaza kurulum (PWA)
- Yedek al ve yedekten yükle
- Tüm verileri sil (onaylı)

### 5.2 v1'e dahil değil

Cihazlar arası eşitleme, paylaşımlı listeler, tekrarlayan görevler, hatırlatma bildirimleri, takvim görünümü.

## 6. Kullanıcı deneyimi

- **Giriş yok:** Site açılır açılmaz görev eklenebilir.
- **Anında tepki:** Ağ beklemesi yoktur.
- **Onay yerine geri al:** Silme ve tamamlama sonrası 5 saniyelik "Geri al". Eski "yalnızca tamamlanan silinir" kuralı kalkar.
- **Hızlı ekleme:** `Rapor yaz yarın 15:00 #iş @acil !1` yazınca tarih, proje, etiket ve öncelik ayrılır; kaydetmeden önce çip olarak görünür.
- **Komut paleti:** `Cmd/Ctrl + K`
- **Kısayollar:** `N` yeni, `/` arama, `J/K` gezinme, `X` tamamla, `E` düzenle, `Delete` sil, `?` yardım
- **Mobil:** alt gezinme, sabit ekleme düğmesi, kaydırarak tamamla veya ertele
- **Durumlar:** boş, yükleme ve hata ekranları; ilk açılışta silinebilir örnek görevler

| Hedef | Değer |
| --- | --- |
| LCP (mobil) | < 1,5 sn |
| INP | < 150 ms |
| CLS | < 0,05 |
| Lighthouse (performans ve erişilebilirlik) | ≥ 95 |
| Erişilebilirlik | WCAG 2.2 AA |

## 7. Klasör yapısı

```
src/
  app/            yönlendirme, düzen, sağlayıcılar
  components/     ui/ (shadcn), layout/
  features/
    tasks/        bileşenler, hook'lar, hızlı ekleme ayrıştırıcısı
    projects/
    tags/
    backup/       dışa ve içe aktarma
  db/             Dexie şeması ve sorgular (depolamaya erişen tek yer)
  i18n/           tr.json, en.json
  lib/
tests/            unit/, e2e/
```

## 8. Güvenlik ve gizlilik

- Görevler hiçbir sunucuya gönderilmez.
- İçe aktarılan dosya güvenilmez kabul edilir: boyut sınırı ve Zod doğrulaması.
- Metinler HTML olarak basılmaz; sıkı bir CSP uygulanır.
- Cihazı kullanan herkes görevleri görebilir; hassas bilgi saklamak için uygun değildir.

## 9. Test

| Tür | Kapsam |
| --- | --- |
| Birim (Vitest) | Hızlı ekleme, sıralama, tarih, veritabanı yükseltme, yedek doğrulama |
| Uçtan uca (Playwright) | Ekle, düzenle, tamamla, geri al, sürükle; yenileme sonrası kalıcılık; yedek al ve yükle; çevrimdışı |
| Erişilebilirlik | axe, elle klavye ve VoiceOver kontrolü |

## 10. Aşamalar

Çalışma `rebuild/v2` dalında yapılır; `main` hazır olana kadar değişmez.

- [ ] **Faz 1, temel:** CRA dosyalarını kaldır; Vite, TypeScript, Biome, Tailwind, shadcn/ui, tema, dil, iskelet
- [ ] **Faz 2, veri:** Dexie şeması, sorgular, birim testleri
- [ ] **Faz 3, ana özellikler:** görev işlemleri, geri al, projeler, etiketler, alt görevler, görünümler
- [ ] **Faz 4, deneyim:** hızlı ekleme, komut paleti, kısayollar, sürükle bırak, mobil hareketler
- [ ] **Faz 5, güvence:** yedekleme, PWA, kalıcı depolama
- [ ] **Faz 6, yayın:** testler, performans, README, `main`'e birleştir, Vercel

**v1 bitti sayılır:** 5.1'deki özellikler çalışıyor, sayfa yenilense ve internet kesilse de veriler duruyor, testler geçiyor.

## 11. Yayın

Vercel'e statik site olarak yüklenir. Ortam değişkeni ve veritabanı gerekmez. Sayfa yenilemede 404 olmaması için tüm yollar `index.html`'e yönlendirilir.

İleride eşitleme istenirse depolama erişimi `db/` klasöründe toplandığı için arka uç sonradan eklenebilir.
