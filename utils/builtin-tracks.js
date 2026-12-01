/**
 * 内置精选曲目：无需上传、无需登录即可试听的公开授权音源。
 *
 * 音源分两组：
 * 1. SoundHelix 官方示例 MP3（https://www.soundhelix.com/examples/mp3/），用于演示与测试；
 * 2. Wikimedia Commons 的 CC0 / CC BY / 公有领域录音（古典 22 首 + 爵士 27 首），
 *    通过 Commons 的 MP3 转码直链播放，desc 里标注作者与授权。
 *
 * ── 合规边界（务必如实告知）────────────────────────────────
 * 1. 真机正式版需要把 www.soundhelix.com、upload.wikimedia.org 加入小程序后台
 *    「downloadFile 合法域名」；开发者工具可勾选「不校验合法域名」直接试听。
 * 2. CC BY 曲目已在 desc 标注作者与协议；公有领域/CC0 曲目按来源标注，不主张版权。
 * 3. 游戏 BGM 条目是复古/管弦/街机/钢琴/尾章等常见配乐语汇的风格化示范，与任天堂、
 *    Sony、Microsoft 及任何游戏 IP 无关；官方音乐请到正规渠道收听。
 * 4. Jamendo 免费曲库仍需 client_id；内置曲目不写入本地 storage（只存隐藏名单与改名），
 *    删除只是本机隐藏。
 */

const SOUNDHELIX = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-'

// category / tags 决定每日推荐的场景匹配；新增曲目请沿用同样的键名。
const RAW = [
  { no: 1, name: '晨光序曲', desc: '清晨 · 轻盈电子', category: '内置精选', tags: 'ambient,electronic,内置精选' },
  { no: 2, name: '城市漫游', desc: '通勤 · 流动节拍', category: '内置精选', tags: 'electronic,commute,内置精选' },
  { no: 3, name: '午后微光', desc: '专注 · 舒缓旋律', category: '内置精选', tags: 'ambient,electronic,内置精选' },
  { no: 4, name: '夜航星海', desc: '深夜 · 开阔氛围', category: '内置精选', tags: 'ambient,calm,内置精选' },
  { no: 5, name: '山野回声', desc: '散步 · 自然律动', category: '内置精选', tags: 'ambient,folk,内置精选' },

  // 乡村音乐曲库（示范音源；真实 CC 乡村曲目走 Jamendo）
  { no: 6, name: '乡村公路', desc: '公路 · 旷野气息', category: '乡村曲库', tags: 'country,乡村,folk,americana,内置精选' },
  { no: 7, name: '谷仓晨曲', desc: '清晨 · 田园慢拍', category: '乡村曲库', tags: 'country,乡村,acoustic,内置精选' },

  // 主机游戏 BGM（示范音源；非任何游戏官方原声）
  { no: 8, name: '像素开场', desc: '游戏 · 开场主题', category: '游戏 BGM', tags: 'game,ost,chiptune,游戏bgm,内置精选' },
  { no: 9, name: 'Boss 战前夜', desc: '游戏 · 紧张节拍', category: '游戏 BGM', tags: 'game,ost,electronic,游戏bgm,内置精选' },
  { no: 10, name: '存档点', desc: '游戏 · 休整时刻', category: '游戏 BGM', tags: 'game,ost,ambient,游戏bgm,内置精选' },

  // 塞尔达风格致敬（管弦氛围示范，与任天堂无关）
  { no: 11, name: '海拉鲁风起', desc: '管弦 · 开阔冒险（风格致敬示范）', category: '塞尔达致敬', tags: 'zelda,hyrule,orchestral,塞尔达,内置精选' },
  { no: 12, name: '大师剑之光', desc: '管弦 · 史诗旋律（风格致敬示范）', category: '塞尔达致敬', tags: 'zelda,hyrule,epic,塞尔达,内置精选' },

  // 各类主机游戏 BGM（风格化示范音源，非任何游戏/平台官方原声）
  { no: 13, name: '像素序曲', desc: '8-bit · 开机主题（复古主机风格）', category: '主机 BGM', tags: 'game,ost,chiptune,游戏bgm,主机,retro,内置精选' },
  { no: 14, name: '史诗战场', desc: '管弦 · 大战前奏（日式 RPG 风格）', category: '主机 BGM', tags: 'game,ost,orchestral,epic,游戏bgm,主机,jrpg,内置精选' },
  { no: 15, name: '街机回路', desc: '电子 · 高速关卡（街机风格）', category: '主机 BGM', tags: 'game,ost,electronic,arcade,游戏bgm,主机,内置精选' },
  { no: 16, name: '掌机漫步', desc: '钢琴 · 小镇休整（治愈系风格）', category: '主机 BGM', tags: 'game,ost,piano,calm,游戏bgm,主机,内置精选' },
  { no: 17, name: '终章存档', desc: '氛围 · 通关之后（尾章风格）', category: '主机 BGM', tags: 'game,ost,ambient,游戏bgm,主机,ending,内置精选' },

  // 古典曲库 22 首：Wikimedia Commons 的 CC0 / 公有领域录音
  { no: 18, name: "悲怆奏鸣曲 · 如歌的柔板", desc: "贝多芬 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/63/Beethoven,_Sonata_No._8_in_C_Minor_Pathetique,_Op._13_-_II._Adagio_cantabile.ogg/Beethoven,_Sonata_No._8_in_C_Minor_Pathetique,_Op._13_-_II._Adagio_cantabile.ogg.mp3" },
  { no: 19, name: "悲怆奏鸣曲 · 回旋曲", desc: "贝多芬 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/87/Beethoven,_Sonata_No._8_in_C_Minor_Pathetique,_Op._13_-_III._Rondo_-_Allegro.ogg/Beethoven,_Sonata_No._8_in_C_Minor_Pathetique,_Op._13_-_III._Rondo_-_Allegro.ogg.mp3" },
  { no: 20, name: "大提琴奏鸣曲 No.3 · 第二乐章", desc: "贝多芬 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,chamber,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d0/Ludwig_van_Beethoven_%E2%80%94_Cello_Sonata_No._3_(2nd_movement).ogg/Ludwig_van_Beethoven_%E2%80%94_Cello_Sonata_No._3_(2nd_movement).ogg.mp3" },
  { no: 21, name: "图画展览会 · 漫步", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/56/Skidmore_College_Orchestra_-_01_-_Promenade_Allegro_giusto_nel_modo_russico_senza_allegrezza_ma.ogg/Skidmore_College_Orchestra_-_01_-_Promenade_Allegro_giusto_nel_modo_russico_senza_allegrezza_ma.ogg.mp3" },
  { no: 22, name: "图画展览会 · 侏儒", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b3/Skidmore_College_Orchestra_-_02_-_I_Gnomus_Vivo.ogg/Skidmore_College_Orchestra_-_02_-_I_Gnomus_Vivo.ogg.mp3" },
  { no: 23, name: "图画展览会 · 古堡", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e4/Skidmore_College_Orchestra_-_04_-_II_Il_vecchio_castello_Andante.ogg/Skidmore_College_Orchestra_-_04_-_II_Il_vecchio_castello_Andante.ogg.mp3" },
  { no: 24, name: "图画展览会 · 牛车", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f4/Skidmore_College_Orchestra_-_07_-_IV_Bydlo_Sempre_moderato_pesante.ogg/Skidmore_College_Orchestra_-_07_-_IV_Bydlo_Sempre_moderato_pesante.ogg.mp3" },
  { no: 25, name: "图画展览会 · 两个犹太人", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/87/Skidmore_College_Orchestra_-_10_-_VI_Samuel_Goldenberg_and_Schmuyle_Andante.ogg/Skidmore_College_Orchestra_-_10_-_VI_Samuel_Goldenberg_and_Schmuyle_Andante.ogg.mp3" },
  { no: 26, name: "图画展览会 · 墓穴", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,calm,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cf/Skidmore_College_Orchestra_-_12_-_VIII_Catacombae_Sepulcrum_romanum_Largo.ogg/Skidmore_College_Orchestra_-_12_-_VIII_Catacombae_Sepulcrum_romanum_Largo.ogg.mp3" },
  { no: 27, name: "图画展览会 · 基辅大门", desc: "穆索尔斯基 · CC0", category: "古典曲库", tags: "classical,piano,orchestral,epic,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c1/Skidmore_College_Orchestra_-_15_-_X_La_grande_porte_de_Kiev_Allegro_alla_breve_Maestoso_Con_gran.ogg/Skidmore_College_Orchestra_-_15_-_X_La_grande_porte_de_Kiev_Allegro_alla_breve_Maestoso_Con_gran.ogg.mp3" },
  { no: 28, name: "G 弦上的咏叹调", desc: "巴赫 · 公有领域", category: "古典曲库", tags: "classical,baroque,strings,calm,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1e/Air_(Bach).ogg/Air_(Bach).ogg.mp3" },
  { no: 29, name: "C 小调 32 变奏曲", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,piano,focus,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b2/Beethoven_-_32_Variations_in_C_Minor,_WoO_80.ogg/Beethoven_-_32_Variations_in_C_Minor,_WoO_80.ogg.mp3" },
  { no: 30, name: "钢琴奏鸣曲 No.28 · 第一乐章", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,piano,focus,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fe/Beethoven_-_Piano_Sonata_No._28_in_A_Major,_Op._101_-_I._Etwas_lebhaft,_und_mit_der_innigsten_Empfindung.ogg/Beethoven_-_Piano_Sonata_No._28_in_A_Major,_Op._101_-_I._Etwas_lebhaft,_und_mit_der_innigsten_Empfindung.ogg.mp3" },
  { no: 31, name: "钢琴奏鸣曲 No.28 · 第二乐章", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,piano,focus,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bb/Beethoven_-_Piano_Sonata_No._28_in_A_Major,_Op._101_-_II._Lebhaft._Marschm%C3%A4%C3%9Fig.ogg/Beethoven_-_Piano_Sonata_No._28_in_A_Major,_Op._101_-_II._Lebhaft._Marschm%C3%A4%C3%9Fig.ogg.mp3" },
  { no: 32, name: "小提琴协奏曲 · 慢板", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,orchestral,strings,calm,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7f/Beethoven,_Ludwig_van_%E2%80%94_Violin_Concerto_in_D_major,_Op._61,_2nd_movement.ogg/Beethoven,_Ludwig_van_%E2%80%94_Violin_Concerto_in_D_major,_Op._61,_2nd_movement.ogg.mp3" },
  { no: 33, name: "第五交响曲 · 命运敲门", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,orchestral,epic,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e6/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg.mp3" },
  { no: 34, name: "第五交响曲 · 行板", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,orchestral,calm,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_ii._andante_con_moto.ogg/Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_ii._andante_con_moto.ogg.mp3" },
  { no: 35, name: "第六交响曲 · 田园快板", desc: "贝多芬 · 公有领域", category: "古典曲库", tags: "classical,orchestral,nature,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/ba/Ludwig_van_Beethoven_-_symphony_no._6_in_f_major_'pastoral',_op._68_-_iii._allegro.ogg/Ludwig_van_Beethoven_-_symphony_no._6_in_f_major_'pastoral',_op._68_-_iii._allegro.ogg.mp3" },
  { no: 36, name: "钢琴协奏曲 No.19 · 快板", desc: "莫扎特 · 公有领域", category: "古典曲库", tags: "classical,piano,orchestral,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Mozart_Concerto_pour_piano_No.19_F_major_III._Allegro_Assai_(Mozart)_European_Archive.ogg/Mozart_Concerto_pour_piano_No.19_F_major_III._Allegro_Assai_(Mozart)_European_Archive.ogg.mp3" },
  { no: 37, name: "A 小调回旋曲 K.511", desc: "莫扎特 · 公有领域", category: "古典曲库", tags: "classical,piano,focus,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bb/Wolfgang_Amadeus_Mozart_-_rondo_no._3_in_a_minor,_k._511.ogg/Wolfgang_Amadeus_Mozart_-_rondo_no._3_in_a_minor,_k._511.ogg.mp3" },
  { no: 38, name: "月光奏鸣曲 · 小快板", desc: "贝多芬 / Musopen · 公有领域", category: "古典曲库", tags: "classical,piano,calm,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Moonlight_Sonata_Allegretto.ogg/Moonlight_Sonata_Allegretto.ogg.mp3" },
  { no: 39, name: "月光奏鸣曲 · 急板", desc: "贝多芬 / Musopen · 公有领域", category: "古典曲库", tags: "classical,piano,epic,古典,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1d/Moonlight_Sonata_Presto.ogg/Moonlight_Sonata_Presto.ogg.mp3" },

  // 爵士曲库 27 首：Wikimedia Commons 的 CC0 / 公有领域 / CC BY 授权音源
  { no: 40, name: "公园里的爵士", desc: "Manwithmetalpig · CC0", category: "爵士曲库", tags: "jazz,swing,saxophone,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/03/Jazz_at_the_park.ogg/Jazz_at_the_park.ogg.mp3" },
  { no: 41, name: "Main Stem", desc: "US Army Blues · CC0", category: "爵士曲库", tags: "jazz,swing,bigband,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/81/US_Army_Blues_-_02_-_Main_Stem.ogg/US_Army_Blues_-_02_-_Main_Stem.ogg.mp3" },
  { no: 42, name: "Stardust", desc: "US Army Blues · CC0", category: "爵士曲库", tags: "jazz,ballad,bigband,calm,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9d/US_Army_Blues_-_05_-_Stardust.ogg/US_Army_Blues_-_05_-_Stardust.ogg.mp3" },
  { no: 43, name: "Kelli's Number", desc: "US Army Blues · CC0", category: "爵士曲库", tags: "jazz,swing,bigband,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7f/US_Army_Blues_-_08_-_Kellis_Number.ogg/US_Army_Blues_-_08_-_Kellis_Number.ogg.mp3" },
  { no: 44, name: "Barbara", desc: "US Army Blues · CC0", category: "爵士曲库", tags: "jazz,swing,bigband,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/78/US_Army_Blues_-_09_-_Barbara.ogg/US_Army_Blues_-_09_-_Barbara.ogg.mp3" },
  { no: 45, name: "BugaBlue", desc: "US Army Blues · CC0", category: "爵士曲库", tags: "jazz,blues,bigband,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f9/US_Army_Blues_-_10_-_BugaBlue.ogg/US_Army_Blues_-_10_-_BugaBlue.ogg.mp3" },
  { no: 46, name: "Bluin' the Black Keys", desc: "Arthur Schutt · 公有领域", category: "爵士曲库", tags: "jazz,piano,ragtime,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d8/%22Bluin'_the_Black_Keys%22_(1926),_by_Arthur_Schutt.oga/%22Bluin'_the_Black_Keys%22_(1926),_by_Arthur_Schutt.oga.mp3" },
  { no: 47, name: "Some Jazz Fox Trot", desc: "S.J. Stocco · 公有领域", category: "爵士曲库", tags: "jazz,foxtrot,ragtime,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d9/%22Some_Jazz_Fox_Trot%22_by_S.J._Stocco_(1919).oga/%22Some_Jazz_Fox_Trot%22_by_S.J._Stocco_(1919).oga.mp3" },
  { no: 48, name: "At the Jazz Band Ball", desc: "Original Dixieland Jazz Band · 公有领域", category: "爵士曲库", tags: "jazz,dixieland,swing,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/a/a6/At_the_jazz_band_ball_(1918_sound_recording).mp3" },
  { no: 49, name: "Clarinet Marmalade", desc: "USAF Heritage of America Band · 公有领域", category: "爵士曲库", tags: "jazz,dixieland,clarinet,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/d/da/Clarinet_Marmalade_-_Dixie_Players_-_United_States_Air_Force_Heritage_of_America_Band.mp3" },
  { no: 50, name: "Don't Care Blues", desc: "Mamie Smith & Her Jazz Hounds · 公有领域", category: "爵士曲库", tags: "jazz,blues,vocal,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/d/de/Don't_Care_Blues_(10_inch)_-_Mamie_Smith_and_Her_Jazz_Hounds.ogg/Don't_Care_Blues_(10_inch)_-_Mamie_Smith_and_Her_Jazz_Hounds.ogg.mp3" },
  { no: 51, name: "Hesitating Blues", desc: "Art Hickman Orchestra · 公有领域", category: "爵士曲库", tags: "jazz,blues,bigband,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1a/Hesitating_blues_-_Art_Hickman_Orchestra.ogg/Hesitating_blues_-_Art_Hickman_Orchestra.ogg.mp3" },
  { no: 52, name: "Hesitation Blues", desc: "Al Bernard · 公有领域", category: "爵士曲库", tags: "jazz,blues,vocal,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6a/Hesitation_blues_-_Al_Bernard.ogg/Hesitation_blues_-_Al_Bernard.ogg.mp3" },
  { no: 53, name: "Don't Jazz Me Rag", desc: "James Scott · 公有领域", category: "爵士曲库", tags: "jazz,piano,ragtime,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/James_Scott_-_Don't_Jazz_Me_Rag_(1921).ogg/James_Scott_-_Don't_Jazz_Me_Rag_(1921).ogg.mp3" },
  { no: 54, name: "Krooked Blues", desc: "King Oliver's Creole Jazz Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c6/King_Oliver's_Creole_Jazz_Band--_%22Krooked_Blues%22_(1923).ogg/King_Oliver's_Creole_Jazz_Band--_%22Krooked_Blues%22_(1923).ogg.mp3" },
  { no: 55, name: "Royal Garden Blues", desc: "Mary Stafford & Her Jazz Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,vocal,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/3/3b/Mary_Stafford_and_Her_Jazz_Band_-_Royal_Garden_Blues.mp3" },
  { no: 56, name: "Memphis Blues", desc: "Ted Lewis Jazz Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/a/a0/Memphis_Blues-Columbia_A3813-Ted_Lewis_Jazz_Band.mp3" },
  { no: 57, name: "Livery Stable Blues", desc: "Original Dixieland Jass Band · 公有领域", category: "爵士曲库", tags: "jazz,dixieland,swing,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/42/ODJB_Livery_Stable_Blues_1917.ogg/ODJB_Livery_Stable_Blues_1917.ogg.mp3" },
  { no: 58, name: "Jazz Me Blues", desc: "Original Dixieland Jass Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/62/OriginalDixielandJassBand-JazzMeBlues.ogg/OriginalDixielandJassBand-JazzMeBlues.ogg.mp3" },
  { no: 59, name: "St. Louis Blues", desc: "Original Dixieland Jass Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a6/OriginalDixielandJazzBandwithAlBernard_StLouisBlues.ogg/OriginalDixielandJazzBandwithAlBernard_StLouisBlues.ogg.mp3" },
  { no: 60, name: "Ringtail Blues", desc: "Wilbur Sweatman's Jazz Band · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/7/7f/RINGTAIL_BLUES_by_Wilbur_Sweatman's_Jazz_Band_1918.mp3" },
  { no: 61, name: "Tin Roof Blues", desc: "The Original Memphis Five · 公有领域", category: "爵士曲库", tags: "jazz,blues,dixieland,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/d/df/Tin_Roof_Blues_-_Victor_19170_-_The_Original_Memphis_Five.mp3" },
  { no: 62, name: "Way Down Yonder In New Orleans", desc: "U.S. Coast Guard Band · 公有领域", category: "爵士曲库", tags: "jazz,dixieland,brass,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ea/Way_Down_Yonder_In_New_Orleans_-_U.S._Coast_Guard_Band.ogg/Way_Down_Yonder_In_New_Orleans_-_U.S._Coast_Guard_Band.ogg.mp3" },
  { no: 63, name: "Jazz Brunch", desc: "Kevin MacLeod · CC BY 3.0", category: "爵士曲库", tags: "jazz,lounge,calm,cook,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/9/9b/Jazz_Brunch_(ISRC_USUAN1700074).mp3" },
  { no: 64, name: "Modern Jazz Samba", desc: "Kevin MacLeod · CC BY 3.0", category: "爵士曲库", tags: "jazz,bossa,lounge,cook,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/d/d4/Modern_Jazz_Samba_(ISRC_USUAN1100153).mp3" },
  { no: 65, name: "Night on the Docks", desc: "Kevin MacLeod · CC BY 3.0", category: "爵士曲库", tags: "jazz,piano,noir,calm,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/d/d7/Night_on_the_Docks_-_Piano_(ISRC_USUAN1100135).mp3" },
  { no: 66, name: "Piano Hop Jazz", desc: "Antti Luode · CC BY 3.0", category: "爵士曲库", tags: "jazz,piano,lounge,focus,爵士,内置精选", credit: "wikimedia", file: "https://upload.wikimedia.org/wikipedia/commons/1/1b/Piano_Hop_Jazz_Something_(Antti_Luode).mp3" },
]

module.exports = RAW.map((r) => ({
  id: 'builtin-' + String(r.no).padStart(2, '0'),
  name: r.name,
  artist: r.credit === 'wikimedia' ? 'Wikimedia Commons · 授权音源' : 'SoundHelix · 演示音源',
  category: r.category || '内置精选',
  tags: r.tags || 'ambient,instrumental,内置精选',
  desc: r.desc,
  source: 'external',
  kind: 'audio',
  path: '',
  url: r.file || SOUNDHELIX + r.no + '.mp3',
  size: 0,
  addedAt: '内置',
  builtin: true,
}))
