export type TextDirection = 'ltr' | 'rtl';

export interface LoveTranslation {
  readonly id: number;
  readonly language: string;
  readonly nativeName: string;
  readonly script: string;
  readonly dir: TextDirection;
  readonly text: string;
}

/**
 * Complete, curated dataset of EXACTLY 143 distinct world languages
 * affectionately expressing "I love you my honeybun".
 */
export const LOVE_LANGUAGES: readonly LoveTranslation[] = [
  // 1–10: Global Classics & South Asian
  { id: 1, language: 'English', nativeName: 'English', script: 'Latin', dir: 'ltr', text: 'I love you my honeybun' },
  { id: 2, language: 'Bengali', nativeName: 'বাংলা', script: 'Bengali', dir: 'ltr', text: 'আমি তোমায় ভালোবাসি, আমার সোনা' },
  { id: 3, language: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', dir: 'ltr', text: 'मैं तुमसे प्यार करता हूँ, मेरी मीठी जान' },
  { id: 4, language: 'Urdu', nativeName: 'اردو', script: 'Arabic', dir: 'rtl', text: 'میں تم سے پیار کرتا ہوں، میری پیاری جان' },
  { id: 5, language: 'Arabic', nativeName: 'العربية', script: 'Arabic', dir: 'rtl', text: 'أحبك يا عسلتي الحلوة' },
  { id: 6, language: 'Hebrew', nativeName: 'עברית', script: 'Hebrew', dir: 'rtl', text: 'אני אוהב אותך, מתוקה שלי' },
  { id: 7, language: 'Persian', nativeName: 'فارسی', script: 'Arabic', dir: 'rtl', text: 'دوستت دارم، عسلکم' },
  { id: 8, language: 'Mandarin Chinese', nativeName: '简体中文', script: 'Han (Simplified)', dir: 'ltr', text: '我爱你，我的小甜心' },
  { id: 9, language: 'Cantonese', nativeName: '粵語', script: 'Han (Traditional)', dir: 'ltr', text: '我愛你，我嘅小甜心' },
  { id: 10, language: 'Japanese', nativeName: '日本語', script: 'Japanese', dir: 'ltr', text: '愛してるよ、ぼくのハニー' },

  // 11–20: East Asian, European & Mediterranean
  { id: 11, language: 'Korean', nativeName: '한국어', script: 'Hangul', dir: 'ltr', text: '사랑해, 나의 달콤한 자기야' },
  { id: 12, language: 'French', nativeName: 'Français', script: 'Latin', dir: 'ltr', text: "Je t'aime, mon petit sucre" },
  { id: 13, language: 'Spanish', nativeName: 'Español', script: 'Latin', dir: 'ltr', text: 'Te amo, mi dulzura' },
  { id: 14, language: 'Portuguese', nativeName: 'Português', script: 'Latin', dir: 'ltr', text: 'Eu te amo, meu docinho' },
  { id: 15, language: 'Italian', nativeName: 'Italiano', script: 'Latin', dir: 'ltr', text: 'Ti amo, mio dolcetto' },
  { id: 16, language: 'German', nativeName: 'Deutsch', script: 'Latin', dir: 'ltr', text: 'Ich liebe dich, mein Honigschatz' },
  { id: 17, language: 'Russian', nativeName: 'Русский', script: 'Cyrillic', dir: 'ltr', text: 'Я люблю тебя, моя сладенькая' },
  { id: 18, language: 'Ukrainian', nativeName: 'Українська', script: 'Cyrillic', dir: 'ltr', text: 'Я кохаю тебе, моє сонечко' },
  { id: 19, language: 'Greek', nativeName: 'Ελληνικά', script: 'Greek', dir: 'ltr', text: "Σ' αγαπώ, μελάκι μου" },
  { id: 20, language: 'Turkish', nativeName: 'Türkçe', script: 'Latin', dir: 'ltr', text: 'Seni seviyorum, balım benim' },

  // 21–30: Southeast Asian, African & Caucasian
  { id: 21, language: 'Vietnamese', nativeName: 'Tiếng Việt', script: 'Latin', dir: 'ltr', text: 'Anh yêu em, bé mật ngọt của anh' },
  { id: 22, language: 'Thai', nativeName: 'ไทย', script: 'Thai', dir: 'ltr', text: 'ฉันรักเธอ ที่รักหวานใจของฉัน' },
  { id: 23, language: 'Indonesian', nativeName: 'Bahasa Indonesia', script: 'Latin', dir: 'ltr', text: 'Aku mencintaimu, sayangku yang manis' },
  { id: 24, language: 'Malay', nativeName: 'Bahasa Melayu', script: 'Latin', dir: 'ltr', text: 'Saya sayang awak, buah hatiku' },
  { id: 25, language: 'Tagalog', nativeName: 'Tagalog', script: 'Latin', dir: 'ltr', text: 'Mahal kita, aking mahal na matamis' },
  { id: 26, language: 'Swahili', nativeName: 'Kiswahili', script: 'Latin', dir: 'ltr', text: 'Nakupenda, asali yangu tamu' },
  { id: 27, language: 'Amharic', nativeName: 'አማርኛ', script: 'Ethiopic', dir: 'ltr', text: 'እወድሻለሁ ማሬ' },
  { id: 28, language: 'Yoruba', nativeName: 'Yorùbá', script: 'Latin', dir: 'ltr', text: 'Mo nífẹ̀ẹ́ rẹ, oyin mi' },
  { id: 29, language: 'Zulu', nativeName: 'isiZulu', script: 'Latin', dir: 'ltr', text: 'Ngiyakuthanda, sithandwa sami esimnandi' },
  { id: 30, language: 'Georgian', nativeName: 'ქართული', script: 'Georgian', dir: 'ltr', text: 'მიყვარხარ, ჩემო ტკბილო' },

  // 31–40: Armenian & South Asian Scripts
  { id: 31, language: 'Armenian', nativeName: 'Հայերեն', script: 'Armenian', dir: 'ltr', text: 'Սիրում եմ քեզ, իմ քաղցրիկ' },
  { id: 32, language: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', dir: 'ltr', text: 'உன்னை காதலிக்கிறேன், என் தேனே' },
  { id: 33, language: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', dir: 'ltr', text: 'నేను నిన్ను ప్రేమిస్తున్నాను, నా తేనెపాప' },
  { id: 34, language: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', dir: 'ltr', text: 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു, എന്റെ തേൻമണി' },
  { id: 35, language: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', dir: 'ltr', text: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ, ನನ್ನ ಜೇನುತುಪ್ಪ' },
  { id: 36, language: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', dir: 'ltr', text: 'હું તને પ્રેમ કરું છું, મારી મીઠડી' },
  { id: 37, language: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', dir: 'ltr', text: 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ, ਮੇਰੀ ਮਿੱਠੀ ਜਾਨ' },
  { id: 38, language: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', dir: 'ltr', text: 'मी तुझ्यावर प्रेम करतो, माझ्या गोड परी' },
  { id: 39, language: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', dir: 'ltr', text: 'म तिमीलाई माया गर्छु, मेरो मीठो माया' },
  { id: 40, language: 'Sinhala', nativeName: 'සිංහල', script: 'Sinhala', dir: 'ltr', text: 'මම ඔයාට ආදරෙයි, මගේ මී පැණිය' },

  // 41–50: Southeast Asian, Himalayan & Central Asian
  { id: 41, language: 'Burmese', nativeName: 'မြန်မာ', script: 'Myanmar', dir: 'ltr', text: 'မင်းကိုချစ်တယ် ငါ့ရဲ့ပျားရည်ချိုလေး' },
  { id: 42, language: 'Khmer', nativeName: 'ខ្មែរ', script: 'Khmer', dir: 'ltr', text: 'បងស្រឡាញ់អូន ទឹកឃ្មុំផ្អែមរបស់បង' },
  { id: 43, language: 'Lao', nativeName: 'ລາວ', script: 'Lao', dir: 'ltr', text: 'ຂ້ອຍຮັກເຈົ້າ ທີ່ຮັກຫວານໃຈຂອງຂ້ອຍ' },
  { id: 44, language: 'Tibetan', nativeName: 'བོད་སྐད', script: 'Tibetan', dir: 'ltr', text: 'ང་ཁྱོད་ལ་དགའ། ངའི་སྙིང་གི་མངར་མོ།' },
  { id: 45, language: 'Mongolian', nativeName: 'Монгол', script: 'Cyrillic', dir: 'ltr', text: 'Би чамд хайртай, миний хонгорхон' },
  { id: 46, language: 'Kazakh', nativeName: 'Қазақша', script: 'Cyrillic', dir: 'ltr', text: 'Мен сені сүйемін, менің тәтті жаным' },
  { id: 47, language: 'Uzbek', nativeName: 'Oʻzbekcha', script: 'Latin', dir: 'ltr', text: 'Men seni sevaman, mening shirin asalim' },
  { id: 48, language: 'Azerbaijani', nativeName: 'Azərbaycan', script: 'Latin', dir: 'ltr', text: 'Səni sevirəm, mənim şirin balım' },
  { id: 49, language: 'Kyrgyz', nativeName: 'Кыргызча', script: 'Cyrillic', dir: 'ltr', text: 'Мен сени сүйөм, менин таттуу жаным' },
  { id: 50, language: 'Tajik', nativeName: 'Тоҷикӣ', script: 'Cyrillic', dir: 'ltr', text: 'Ман туро дӯст медорам, асалаки ман' },

  // 51–60: Central, Eastern & Balkan European
  { id: 51, language: 'Polish', nativeName: 'Polski', script: 'Latin', dir: 'ltr', text: 'Kocham cię, mój słodki skarbie' },
  { id: 52, language: 'Czech', nativeName: 'Čeština', script: 'Latin', dir: 'ltr', text: 'Miluji tě, můj sladký medvídku' },
  { id: 53, language: 'Slovak', nativeName: 'Slovenčina', script: 'Latin', dir: 'ltr', text: 'Ľúbim ťa, môj sladký miláčik' },
  { id: 54, language: 'Hungarian', nativeName: 'Magyar', script: 'Latin', dir: 'ltr', text: 'Szeretlek, édes kis drágám' },
  { id: 55, language: 'Romanian', nativeName: 'Română', script: 'Latin', dir: 'ltr', text: 'Te iubesc, scumpetea mea dulce' },
  { id: 56, language: 'Bulgarian', nativeName: 'Български', script: 'Cyrillic', dir: 'ltr', text: 'Обичам те, мое сладко мече' },
  { id: 57, language: 'Serbian', nativeName: 'Српски', script: 'Cyrillic', dir: 'ltr', text: 'Волим те, мој слатки медени' },
  { id: 58, language: 'Croatian', nativeName: 'Hrvatski', script: 'Latin', dir: 'ltr', text: 'Volim te, moj slatki medeni' },
  { id: 59, language: 'Bosnian', nativeName: 'Bosanski', script: 'Latin', dir: 'ltr', text: 'Volim te, moja slatka ljubavi' },
  { id: 60, language: 'Slovenian', nativeName: 'Slovenščina', script: 'Latin', dir: 'ltr', text: 'Ljubim te, moj sladki cukrček' },

  // 61–70: Western, Nordic & Celtic European
  { id: 61, language: 'Dutch', nativeName: 'Nederlands', script: 'Latin', dir: 'ltr', text: 'Ik hou van jou, mijn zoete schat' },
  { id: 62, language: 'Swedish', nativeName: 'Svenska', script: 'Latin', dir: 'ltr', text: 'Jag älskar dig, min lilla sötnos' },
  { id: 63, language: 'Norwegian', nativeName: 'Norsk', script: 'Latin', dir: 'ltr', text: 'Jeg elsker deg, min søte skatt' },
  { id: 64, language: 'Danish', nativeName: 'Dansk', script: 'Latin', dir: 'ltr', text: 'Jeg elsker dig, min søde skat' },
  { id: 65, language: 'Finnish', nativeName: 'Suomi', script: 'Latin', dir: 'ltr', text: 'Rakastan sinua, kultaseni' },
  { id: 66, language: 'Icelandic', nativeName: 'Íslenska', script: 'Latin', dir: 'ltr', text: 'Ég elska þig, sæta elskan mín' },
  { id: 67, language: 'Irish', nativeName: 'Gaeilge', script: 'Latin', dir: 'ltr', text: 'Is breá liom thú, a mhuirnín mhilis' },
  { id: 68, language: 'Welsh', nativeName: 'Cymraeg', script: 'Latin', dir: 'ltr', text: "Rwy'n dy garu di, fy nghariad mêl" },
  { id: 69, language: 'Scottish Gaelic', nativeName: 'Gàidhlig', script: 'Latin', dir: 'ltr', text: 'Tha gaol agam ort, a ghràidh mhìlis' },
  { id: 70, language: 'Basque', nativeName: 'Euskara', script: 'Latin', dir: 'ltr', text: 'Maite zaitut, nire ezti maitea' },

  // 71–80: Regional European & Baltic
  { id: 71, language: 'Catalan', nativeName: 'Català', script: 'Latin', dir: 'ltr', text: "T'estimo, dolçor meva" },
  { id: 72, language: 'Galician', nativeName: 'Galego', script: 'Latin', dir: 'ltr', text: 'Ámote, meu doce de mel' },
  { id: 73, language: 'Maltese', nativeName: 'Malti', script: 'Latin', dir: 'ltr', text: 'Inħobbok, ħlewwa tiegħi' },
  { id: 74, language: 'Albanian', nativeName: 'Shqip', script: 'Latin', dir: 'ltr', text: 'Të dua, mjaltëza ime' },
  { id: 75, language: 'Lithuanian', nativeName: 'Lietuvių', script: 'Latin', dir: 'ltr', text: 'Aš tave myliu, mano saldžioji' },
  { id: 76, language: 'Latvian', nativeName: 'Latviešu', script: 'Latin', dir: 'ltr', text: 'Es tevi mīlu, mans saldais sirsniņ' },
  { id: 77, language: 'Estonian', nativeName: 'Eesti', script: 'Latin', dir: 'ltr', text: 'Ma armastan sind, mu kallis mesilane' },
  { id: 78, language: 'Belarusian', nativeName: 'Беларуская', script: 'Cyrillic', dir: 'ltr', text: 'Я кахаю цябе, мая салодкая' },
  { id: 79, language: 'Macedonian', nativeName: 'Македонски', script: 'Cyrillic', dir: 'ltr', text: 'Те сакам, мое слатко медче' },
  { id: 80, language: 'Luxembourgish', nativeName: 'Lëtzebuergesch', script: 'Latin', dir: 'ltr', text: 'Ech hunn dech gär, mäi séisse Schatz' },

  // 81–90: African Languages
  { id: 81, language: 'Somali', nativeName: 'Soomaali', script: 'Latin', dir: 'ltr', text: 'Waan ku jeclahay, malabkayga macaan' },
  { id: 82, language: 'Hausa', nativeName: 'Hausa', script: 'Latin', dir: 'ltr', text: 'Ina son ki, zumata mai zaki' },
  { id: 83, language: 'Igbo', nativeName: 'Igbo', script: 'Latin', dir: 'ltr', text: "A hụrụ m gị n'anya, mmanụ aṅụ m" },
  { id: 84, language: 'Afrikaans', nativeName: 'Afrikaans', script: 'Latin', dir: 'ltr', text: 'Ek is lief vir jou, my soet heuning' },
  { id: 85, language: 'Malagasy', nativeName: 'Malagasy', script: 'Latin', dir: 'ltr', text: 'Tiako ianao, ry tanteliko mamy' },
  { id: 86, language: 'Xhosa', nativeName: 'isiXhosa', script: 'Latin', dir: 'ltr', text: 'Ndiyakuthanda, sithandwa sam esimnandi' },
  { id: 87, language: 'Shona', nativeName: 'chiShona', script: 'Latin', dir: 'ltr', text: 'Ndinokuda, uchi hwangu hunotapira' },
  { id: 88, language: 'Sesotho', nativeName: 'Sesotho', script: 'Latin', dir: 'ltr', text: 'Ke a o rata, mahe a ka a monate' },
  { id: 89, language: 'Setswana', nativeName: 'Setswana', script: 'Latin', dir: 'ltr', text: 'Ke a go rata, tswina ya me e e monate' },
  { id: 90, language: 'Kinyarwanda', nativeName: 'Ikinyarwanda', script: 'Latin', dir: 'ltr', text: 'Ndagukunda, buki bwanjye bwiza' },

  // 91–100: Horn/East/West Africa & Polynesian / Pacific
  { id: 91, language: 'Luganda', nativeName: 'Luganda', script: 'Latin', dir: 'ltr', text: "Nkwagala nnyo, omubisi gwange ogw'enjuki" },
  { id: 92, language: 'Wolof', nativeName: 'Wolof', script: 'Latin', dir: 'ltr', text: 'Dama la bëgg, sama lem bu neex' },
  { id: 93, language: 'Tigrinya', nativeName: 'ትግርኛ', script: 'Ethiopic', dir: 'ltr', text: 'የፍቅረኪ እየ ማዓረይ' },
  { id: 94, language: 'Oromo', nativeName: 'Afaan Oromoo', script: 'Latin', dir: 'ltr', text: "Sin jaalladha, damma koo mi'aawaa" },
  { id: 95, language: 'Maori', nativeName: 'Te Reo Māori', script: 'Latin', dir: 'ltr', text: 'Aroha ahau ki a koe, taku mīere reka' },
  { id: 96, language: 'Hawaiian', nativeName: 'ʻŌlelo Hawaiʻi', script: 'Latin', dir: 'ltr', text: 'Aloha au iā ʻoe, kuʻu meli ʻono' },
  { id: 97, language: 'Samoan', nativeName: 'Gagana Sāmoa', script: 'Latin', dir: 'ltr', text: "Ou te alofa ia te oe, la'u meli suamalie" },
  { id: 98, language: 'Tongan', nativeName: 'Lea Faka-Tonga', script: 'Latin', dir: 'ltr', text: 'ʻOku ou ʻofa atu, ko ʻeku hone melie' },
  { id: 99, language: 'Fijian', nativeName: 'Vosa Vakaviti', script: 'Latin', dir: 'ltr', text: 'Au domoni iko, noqu oni kamikamica' },
  { id: 100, language: 'Tahitian', nativeName: 'Reo Tahiti', script: 'Latin', dir: 'ltr', text: "Ua here au ia oe, ta'u meli monamona" },

  // 101–110: Indigenous Americas, Classical, Constructed & RTL
  { id: 101, language: 'Quechua', nativeName: 'Runasimi', script: 'Latin', dir: 'ltr', text: 'Kuyaykim, miski urpillay' },
  { id: 102, language: 'Guarani', nativeName: "Avañe'ẽ", script: 'Latin', dir: 'ltr', text: "Rohayhu, che eíra he'ẽ" },
  { id: 103, language: 'Nahuatl', nativeName: 'Nāhuatl', script: 'Latin', dir: 'ltr', text: 'Nimitzneki, nonecuhtzintli' },
  { id: 104, language: 'Navajo', nativeName: 'Diné Bizaad', script: 'Latin', dir: 'ltr', text: 'Ayóó ánííníshʼní, shichʼooní' },
  { id: 105, language: 'Cherokee', nativeName: 'ᏣᎳᎩ', script: 'Cherokee', dir: 'ltr', text: 'ᎬᎨᏳᎢ, ᏩᏚᎵ ᎠᏆᏤᎵ' },
  { id: 106, language: 'Esperanto', nativeName: 'Esperanto', script: 'Latin', dir: 'ltr', text: 'Mi amas vin, mia dolĉa mielo' },
  { id: 107, language: 'Latin', nativeName: 'Latina', script: 'Latin', dir: 'ltr', text: 'Te amo, melculum meum' },
  { id: 108, language: 'Yiddish', nativeName: 'ייִדיש', script: 'Hebrew', dir: 'rtl', text: 'איך האָב דיך ליב, מײַן זיסער האָניק' },
  { id: 109, language: 'Pashto', nativeName: 'پښتو', script: 'Arabic', dir: 'rtl', text: 'زه تا سره مینه لرم، زما خوږه شاتو' },
  { id: 110, language: 'Sindhi', nativeName: 'سنڌي', script: 'Arabic', dir: 'rtl', text: 'مان توسان پيار ڪريان ٿو، منهنجا مٺڙا' },

  // 111–120: Kurdish, Uyghur, Dhivehi & Additional South Asian
  { id: 111, language: 'Central Kurdish', nativeName: 'کوردیی ناوەندی', script: 'Arabic', dir: 'rtl', text: 'خۆشم دەوێیت، هەنگوینی شیرینم' },
  { id: 112, language: 'Northern Kurdish', nativeName: 'Kurmancî', script: 'Latin', dir: 'ltr', text: 'Ez ji te hez dikim, hingivê min' },
  { id: 113, language: 'Uyghur', nativeName: 'ئۇيغۇرچە', script: 'Arabic', dir: 'rtl', text: 'مەن سىزنى سۆيىمەن، تاتلىق ھەسىلىم' },
  { id: 114, language: 'Dhivehi', nativeName: 'ދިވެހި', script: 'Thaana', dir: 'rtl', text: 'އަހަރެން ތިބާދެކެ ލޯބިވޭ، މާމުއި ފޮދު' },
  { id: 115, language: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali', dir: 'ltr', text: 'মই তোমাক ভাল পাওঁ, মোৰ মৰমৰ মৌ' },
  { id: 116, language: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', dir: 'ltr', text: 'ମୁଁ ତୁମକୁ ଭଲ ପାଏ, ମୋ ମିଠା ମହୁ' },
  { id: 117, language: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', dir: 'ltr', text: 'त्वां कामये, मम मधुरप्रिये' },
  { id: 118, language: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', dir: 'ltr', text: 'हम अहाँ सँ प्रेम करैत छी, हमर मीठ जान' },
  { id: 119, language: 'Bhojpuri', nativeName: 'भोजपुरी', script: 'Devanagari', dir: 'ltr', text: 'हम तोहसे प्यार करेनी, हमार मीठ करेजवा' },
  { id: 120, language: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', dir: 'ltr', text: 'हांव तुजो मोग करतां, म्हज्या गोड मधा' },

  // 121–130: Chinese Varieties, Austronesian & Turkic
  { id: 121, language: 'Traditional Chinese', nativeName: '繁體中文', script: 'Han (Traditional)', dir: 'ltr', text: '我愛你，我的小甜心' },
  { id: 122, language: 'Hokkien', nativeName: '臺語', script: 'Han (Traditional)', dir: 'ltr', text: '我愛你，我的小甜仔' },
  { id: 123, language: 'Cebuano', nativeName: 'Cebuano', script: 'Latin', dir: 'ltr', text: 'Gihigugma tika, akong tam-is nga dugos' },
  { id: 124, language: 'Ilocano', nativeName: 'Ilokano', script: 'Latin', dir: 'ltr', text: 'Ay-ayatenka, nasam-it a diroko' },
  { id: 125, language: 'Javanese', nativeName: 'Basa Jawa', script: 'Latin', dir: 'ltr', text: 'Aku tresna marang sliramu, maduku sing manis' },
  { id: 126, language: 'Sundanese', nativeName: 'Basa Sunda', script: 'Latin', dir: 'ltr', text: 'Abdi bogoh ka anjeun, madu amis kuring' },
  { id: 127, language: 'Balinese', nativeName: 'Basa Bali', script: 'Latin', dir: 'ltr', text: 'Tiang tresna teken ragane, madun tiange manis' },
  { id: 128, language: 'Hmong', nativeName: 'Hmoob', script: 'Latin', dir: 'ltr', text: 'Kuv hlub koj, kuv tus zib ntab qab zib' },
  { id: 129, language: 'Turkmen', nativeName: 'Türkmençe', script: 'Latin', dir: 'ltr', text: 'Men seni söýýärin, meniň süýji balym' },
  { id: 130, language: 'Tatar', nativeName: 'Татарча', script: 'Cyrillic', dir: 'ltr', text: 'Мин сине яратам, минем татлы балым' },

  // 131–143: Final 13 Distinct World Languages
  { id: 131, language: 'Bashkir', nativeName: 'Башҡортса', script: 'Cyrillic', dir: 'ltr', text: 'Мин һине яратам, минең татлы балым' },
  { id: 132, language: 'Chechen', nativeName: 'Нохчийн', script: 'Cyrillic', dir: 'ltr', text: 'Суна хьо еза, сан мерза моз' },
  { id: 133, language: 'Breton', nativeName: 'Brezhoneg', script: 'Latin', dir: 'ltr', text: 'Da garout a ran, ma mel bihan' },
  { id: 134, language: 'Cornish', nativeName: 'Kernewek', script: 'Latin', dir: 'ltr', text: "My a'th kar, ow mel hwek" },
  { id: 135, language: 'Occitan', nativeName: 'Occitan', script: 'Latin', dir: 'ltr', text: "T'aimi, mon pichon mèl" },
  { id: 136, language: 'Sardinian', nativeName: 'Sardu', script: 'Latin', dir: 'ltr', text: "T'amo, mele meu durche" },
  { id: 137, language: 'Corsican', nativeName: 'Corsu', script: 'Latin', dir: 'ltr', text: 'Ti tengu caru, u mo mele dolce' },
  { id: 138, language: 'West Frisian', nativeName: 'Frysk', script: 'Latin', dir: 'ltr', text: 'Ik hâld fan dy, myn swiete huning' },
  { id: 139, language: 'Faroese', nativeName: 'Føroyskt', script: 'Latin', dir: 'ltr', text: 'Eg elski teg, mítt søta hunang' },
  { id: 140, language: 'Greenlandic', nativeName: 'Kalaallisut', script: 'Latin', dir: 'ltr', text: 'Asavakkit, tungusunnitsora' },
  { id: 141, language: 'Inuktitut', nativeName: 'ᐃᓄᒃᑎᑐᑦ', script: 'Canadian Syllabics', dir: 'ltr', text: 'ᓇᒡᓕᒋᕙᒋᑦ, ᓱᑯᐊᕋ' },
  { id: 142, language: 'Kashmiri', nativeName: 'كٲشُر', script: 'Arabic', dir: 'rtl', text: 'بہ چھس ژے سٟتؠ محبت کران، میون مۄدُر' },
  { id: 143, language: 'Dzongkha', nativeName: 'རྫོང་ཁ', script: 'Tibetan', dir: 'ltr', text: 'ང་ཁྱོད་ལུ་དགའ། ངའི་སྦྲང་རྩི་མངར་མོ།' },
];

export const TOTAL_LOVE_LANGUAGES = LOVE_LANGUAGES.length;

export const LOVE_LANGUAGE_BY_ID: ReadonlyMap<number, LoveTranslation> = new Map(
  LOVE_LANGUAGES.map((entry) => [entry.id, entry]),
);

export const DISTINCT_SCRIPTS: readonly string[] = Array.from(
  new Set(LOVE_LANGUAGES.map((entry) => entry.script)),
);
