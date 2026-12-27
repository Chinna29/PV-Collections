/* PV Collection: country list and recognition.
   Each row: [name, flag file, continent, aliases (| separated), 1 = spans two continents].
   To teach it a new spelling, add it to the aliases. To add a place, add a row. */
window.PVCollection = window.PVCollection || {};
(function (PVC) {
  'use strict';

  const ROWS = [
    ["Abkhazia","","Asia","",0],
    ["Afghanistan","af","Asia","islamic republic of afghanistan|afġānistān",0],
    ["Åland Islands","ax","Europe","aaland|aland|ahvenanmaa",0],
    ["Albania","al","Europe","republic of albania|shqipëri|shqipëria|shqipnia",0],
    ["Aldabra Island","sc","Africa","aldabra",0],
    ["Algeria","dz","Africa","people's democratic republic of algeria|dzayer|algérie",0],
    ["American Samoa","as","Oceania","amerika sāmoa|amelika sāmoa|sāmoa amelika",0],
    ["Andorra","ad","Europe","principality of andorra|principat d'andorra",0],
    ["Angola","ao","Africa","republic of angola|república de angola|ʁɛpublika de an'ɡɔla",0],
    ["Anguilla","ai","North America","",0],
    ["Antarctica","aq","Antarctica","",0],
    ["Antigua and Barbuda","ag","North America","",0],
    ["Arctic Territories","","","artic territories|arctic",0],
    ["Argentina","ar","South America","argentine republic|república argentina",0],
    ["Armenia","am","Asia","republic of armenia|hayastan|հայաստանի հանրապետություն",1],
    ["Aruba","aw","North America","",0],
    ["Australia","au","Oceania","commonwealth of australia",0],
    ["Austria","at","Europe","republic of austria|osterreich|oesterreich",0],
    ["Austria-Hungary","","Europe","austro hungarian empire",0],
    ["Azerbaijan","az","Asia","republic of azerbaijan|azərbaycan respublikası",1],
    ["Bahamas","bs","North America","commonwealth of the bahamas|the bahamas|bahama",0],
    ["Bahrain","bh","Asia","kingdom of bahrain|mamlakat al-baḥrayn",0],
    ["Bangladesh","bd","Asia","people's republic of bangladesh|gônôprôjatôntri bangladesh",0],
    ["Barbados","bb","North America","",0],
    ["Belarus","by","Europe","republic of belarus|bielaruś|белоруссия|республика белоруссия|belorussia|byelorussia",0],
    ["Belgium","be","Europe","kingdom of belgium|belgië|belgie|belgien|belgique|koninkrijk belgië|royaume de belgique|königreich belgien",0],
    ["Belize","bz","North America","british honduras",0],
    ["Benin","bj","Africa","republic of benin|république du bénin|dahomey",0],
    ["Bermuda","bm","North America","the islands of bermuda|the bermudas|somers isles",0],
    ["Bhutan","bt","Asia","kingdom of bhutan",0],
    ["Biafra","","Africa","",0],
    ["Bohemia and Moravia","","Europe","",0],
    ["Bolivia","bo","South America","plurinational state of bolivia|buliwya|wuliwya|bolivia, plurinational state of|estado plurinacional de bolivia|buliwya mamallaqta|wuliwya suyu|tetã volívia",0],
    ["Bosnia and Herzegovina","ba","Europe","bosnia-herzegovina|босна и херцеговина|bosnia|bosnia & herzegovina",0],
    ["Botswana","bw","Africa","republic of botswana|lefatshe la botswana",0],
    ["Bougainville","","Oceania","",0],
    ["Bouvet Island","bv","Antarctica","bouvetøya|bouvet-øya",0],
    ["Brazil","br","South America","federative republic of brazil|brasil|república federativa do brasil",0],
    ["British Caribbean Territories","","North America","",0],
    ["British India","","Asia","",0],
    ["British Indian Ocean Territory","io","Africa","",0],
    ["British North Borneo","","Asia","north borneo",0],
    ["British Virgin Islands","vg","North America","virgin islands|virgin islands, british",0],
    ["British West Africa","","Africa","",0],
    ["Brunei","bn","Asia","nation of brunei, abode of peace|brunei darussalam|nation of brunei|the abode of peace",0],
    ["Bulgaria","bg","Europe","republic of bulgaria|република българия",0],
    ["Burkina Faso","bf","Africa","upper volta",0],
    ["Burma (Japanese occupation)","","Asia","japanese occupation of burma",0],
    ["Burundi","bi","Africa","republic of burundi|republika y'uburundi|république du burundi",0],
    ["Cambodia","kh","Asia","kingdom of cambodia|kampuchea",0],
    ["Cameroon","cm","Africa","republic of cameroon|république du cameroun",0],
    ["Canada","ca","North America","",0],
    ["Cape Verde","cv","Africa","republic of cabo verde|república de cabo verde",0],
    ["Caribbean Netherlands","bq","North America","bonaire, sint eustatius and saba|bes islands|bonaire sint eustatius and saba",0],
    ["Catalonia","es-ct","Europe","",0],
    ["Cayman Islands","ky","North America","cayman island|cayman",0],
    ["Central African Republic","cf","Africa","république centrafricaine",0],
    ["Central African States","","Africa","beac|central african cfa",0],
    ["Chad","td","Africa","republic of chad|tchad|république du tchad",0],
    ["Chechnya","","Europe","",0],
    ["Chile","cl","South America","republic of chile|república de chile",0],
    ["China","cn","Asia","people's republic of china|zhōngguó|zhongguo|zhonghua|中华人民共和国|zhōnghuá rénmín gònghéguó",0],
    ["Christmas Island","cx","Oceania","territory of christmas island",0],
    ["Cocos (Keeling) Islands","cc","Oceania","territory of the cocos (keeling) islands|keeling islands|cocos islands",0],
    ["Colombia","co","South America","republic of colombia|república de colombia",0],
    ["Comoros","km","Africa","union of the comoros|union des comores|udzima wa komori|al-ittiḥād al-qumurī",0],
    ["Confederate States","","North America","confederate states of america",0],
    ["Congo (Brazzaville)","cg","Africa","republic of the congo|congo|congo-brazzaville|congo brazzaville",0],
    ["Congo (Kinshasa)","cd","Africa","dr congo|democratic republic of the congo|congo-kinshasa|congo, the democratic republic of the|democratic republic of congo|zaire|drc|congo kinshasa|belgian congo",0],
    ["Cook Islands","ck","Oceania","kūki 'āirani|cook island",0],
    ["Costa Rica","cr","North America","republic of costa rica|república de costa rica",0],
    ["Croatia","hr","Europe","republic of croatia|hrvatska|republika hrvatska",0],
    ["Cuba","cu","North America","republic of cuba|república de cuba",0],
    ["Curaçao","cw","North America","country of curaçao|curacao|kòrsou|land curaçao|pais kòrsou|curaco",0],
    ["Curaçao and Sint Maarten","cw","North America","curacao & sint maarten|curaco & sint marten|curacao and st maarten|caribbean guilder",0],
    ["Cyprus","cy","Europe","republic of cyprus|kýpros|kıbrıs|κυπριακή δημοκρατία|kıbrıs cumhuriyeti",1],
    ["Czechia","cz","Europe","czech republic|česká republika|česko|czech",0],
    ["Czechoslovakia","","Europe","ceskoslovensko",0],
    ["Danzig","","Europe","free city of danzig",0],
    ["Denmark","dk","Europe","kingdom of denmark|danmark|kongeriget danmark",0],
    ["Djibouti","dj","Africa","republic of djibouti|jabuuti|gabuuti|république de djibouti|gabuutih ummuuno|jamhuuriyadda jabuuti",0],
    ["Dominica","dm","North America","commonwealth of dominica|dominique|wai‘tu kubuli",0],
    ["Dominican Republic","do","North America","",0],
    ["Dutch Guiana","","South America","surinam",0],
    ["East Africa","","Africa","east african currency board|british east africa",0],
    ["East Germany","","Europe","gdr|ddr|german democratic republic",0],
    ["Eastern Caribbean States","","North America","east caribbean|oecs|eastern caribbean",0],
    ["Ecuador","ec","South America","republic of ecuador|república del ecuador",0],
    ["Egypt","eg","Africa","arab republic of egypt|misr",0],
    ["El Salvador","sv","North America","republic of el salvador|república de el salvador",0],
    ["England","gb-eng","Europe","great britain england|bank of england",0],
    ["Equatorial Guinea","gq","Africa","republic of equatorial guinea|república de guinea ecuatorial|république de guinée équatoriale|república da guiné equatorial",0],
    ["Eritrea","er","Africa","state of eritrea|ሃገረ ኤርትራ|dawlat iritriyá|ʾertrā|iritriyā",0],
    ["Estonia","ee","Europe","republic of estonia|eesti|eesti vabariik",0],
    ["Eswatini","sz","Africa","kingdom of eswatini|swaziland|weswatini|swatini|ngwane|umbuso weswatini",0],
    ["Ethiopia","et","Africa","federal democratic republic of ethiopia|ʾītyōṗṗyā|የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ",0],
    ["European Union","eu","Europe","europe union|eu|euro|eurozone|europe",0],
    ["Falkland Islands","fk","South America","islas malvinas|falkland islands (malvinas)|falkland|falklands|malvinas",0],
    ["Faroe Islands","fo","Europe","føroyar|færøerne|faeroe islands|faroe",0],
    ["Fiji","fj","Oceania","republic of fiji|viti|matanitu ko viti|fijī gaṇarājya",0],
    ["Finland","fi","Europe","republic of finland|suomi|suomen tasavalta|republiken finland",0],
    ["France","fr","Europe","french republic|république française",0],
    ["French Equatorial Africa","","Africa","",0],
    ["French Guiana","gf","South America","guiana|guyane",0],
    ["French India","","Asia","",0],
    ["French Indochina","","Asia","indochina|indochine",0],
    ["French Pacific Territories","","Oceania","cfp",0],
    ["French Polynesia","pf","Oceania","polynésie française|pōrīnetia farāni|tahiti",0],
    ["French Southern and Antarctic Lands","tf","Antarctica","territory of the french southern and antarctic lands|french southern territories",0],
    ["French West Africa","","Africa","afrique occidentale",0],
    ["Gabon","ga","Africa","gabonese republic|république gabonaise",0],
    ["Gambia","gm","Africa","republic of the gambia|the gambia",0],
    ["Georgia","ge","Asia","sakartvelo",1],
    ["Germany","de","Europe","federal republic of germany|bundesrepublik deutschland|deutschland",0],
    ["Ghana","gh","Africa","republic of ghana",0],
    ["Gibraltar","gi","Europe","",0],
    ["Gran Colombia","","South America","",0],
    ["Greece","gr","Europe","hellenic republic|elláda|ελληνική δημοκρατία|hellas",0],
    ["Greenland","gl","North America","grønland",0],
    ["Grenada","gd","North America","",0],
    ["Guadeloupe","gp","North America","gwadloup",0],
    ["Guam","gu","Oceania","guåhån",0],
    ["Guatemala","gt","North America","republic of guatemala",0],
    ["Guernsey","gg","Europe","bailiwick of guernsey|bailliage de guernesey",0],
    ["Guinea","gn","Africa","republic of guinea|république de guinée",0],
    ["Guinea-Bissau","gw","Africa","republic of guinea-bissau|república da guiné-bissau|guinea bissau",0],
    ["Guyana","gy","South America","co-operative republic of guyana|british guiana",0],
    ["Haiti","ht","North America","republic of haiti|république d'haïti|repiblik ayiti",0],
    ["Hawaii","","North America","",0],
    ["Heard Island and McDonald Islands","hm","Antarctica","",0],
    ["Honduras","hn","North America","republic of honduras|república de honduras",0],
    ["Hong Kong","hk","Asia","hong kong special administrative region of the people's republic of china|hongkong",0],
    ["Hungary","hu","Europe","magyar",0],
    ["Hutt River Province","","Oceania","hutt river",0],
    ["Hyderabad","","Asia","hyderabad state",0],
    ["Iceland","is","Europe","island|republic of iceland|lýðveldið ísland",0],
    ["India","in","Asia","republic of india|bhārat|bharat ganrajya|இந்தியா|bharat|hindustan",0],
    ["Indonesia","id","Asia","republic of indonesia|republik indonesia",0],
    ["Iran","ir","Asia","islamic republic of iran|iran, islamic republic of|jomhuri-ye eslāmi-ye irān|persia",0],
    ["Iraq","iq","Asia","republic of iraq|jumhūriyyat al-‘irāq|irak",0],
    ["Ireland","ie","Europe","republic of ireland|éire|poblacht na héireann",0],
    ["Isle of Man","im","Europe","ellan vannin|mann|mannin|the isle of man",0],
    ["Israel","il","Asia","state of israel|medīnat yisrā'el",0],
    ["Italy","it","Europe","italian republic|repubblica italiana",0],
    ["Ivory Coast","ci","Africa","republic of côte d'ivoire|côte d'ivoire|cote d'ivoire|république de côte d'ivoire|cote divoire",0],
    ["Jamaica","jm","North America","",0],
    ["Japan","jp","Asia","nippon|nihon",0],
    ["Jersey","je","Europe","bailiwick of jersey|bailliage de jersey|bailliage dé jèrri",0],
    ["Jordan","jo","Asia","hashemite kingdom of jordan|al-mamlakah al-urdunīyah al-hāshimīyah",0],
    ["Katanga","","Africa","",0],
    ["Kazakhstan","kz","Asia","republic of kazakhstan|qazaqstan|казахстан|қазақстан республикасы|qazaqstan respublïkası|республика казахстан|respublika kazakhstan",1],
    ["Kenya","ke","Africa","republic of kenya|jamhuri ya kenya",0],
    ["Kiribati","ki","Oceania","independent and sovereign republic of kiribati|republic of kiribati|ribaberiki kiribati",0],
    ["Kosovo","xk","Europe","",0],
    ["Kurdistan","","Asia","",0],
    ["Kuwait","kw","Asia","state of kuwait|dawlat al-kuwait",0],
    ["Kyrgyzstan","kg","Asia","kyrgyz republic|киргизия|кыргыз республикасы|kyrgyz respublikasy|kirghizstan|kyrgyz",0],
    ["Laos","la","Asia","lao people's democratic republic|sathalanalat paxathipatai paxaxon lao|lao",0],
    ["Latvia","lv","Europe","republic of latvia|latvijas republika",0],
    ["Lebanon","lb","Asia","lebanese republic|al-jumhūrīyah al-libnānīyah",0],
    ["Lesotho","ls","Africa","kingdom of lesotho|muso oa lesotho",0],
    ["Liberia","lr","Africa","republic of liberia",0],
    ["Libya","ly","Africa","state of libya|dawlat libya",0],
    ["Liechtenstein","li","Europe","principality of liechtenstein|fürstentum liechtenstein",0],
    ["Lithuania","lt","Europe","republic of lithuania|lietuvos respublika",0],
    ["Luxembourg","lu","Europe","grand duchy of luxembourg|grand-duché de luxembourg|großherzogtum luxemburg|groussherzogtum lëtzebuerg",0],
    ["Macau","mo","Asia","macao special administrative region of the people's republic of china|macao|中華人民共和國澳門特別行政區|região administrativa especial de macau da república popular da china",0],
    ["Madagascar","mg","Africa","republic of madagascar|repoblikan'i madagasikara|république de madagascar",0],
    ["Malawi","mw","Africa","republic of malawi|nyasaland",0],
    ["Malaya","","Asia","",0],
    ["Malaya (Japanese occupation)","","Asia","japanese occupation of malaya",0],
    ["Malaya and British Borneo","","Asia","",0],
    ["Malaysia","my","Asia","",0],
    ["Maldives","mv","Asia","republic of the maldives|maldive islands|dhivehi raajjeyge jumhooriyya|maldive",0],
    ["Mali","ml","Africa","republic of mali|république du mali",0],
    ["Malta","mt","Europe","republic of malta|repubblika ta' malta",0],
    ["Manchukuo","","Asia","manchuria",0],
    ["Marshall Islands","mh","Oceania","republic of the marshall islands|aolepān aorōkin m̧ajeļ|marshall island",0],
    ["Martinique","mq","North America","",0],
    ["Mauritania","mr","Africa","islamic republic of mauritania|al-jumhūriyyah al-ʾislāmiyyah al-mūrītāniyyah",0],
    ["Mauritius","mu","Africa","republic of mauritius|république de maurice",0],
    ["Mayotte","yt","Africa","department of mayotte|département de mayotte",0],
    ["Mexico","mx","North America","united mexican states|mexicanos|estados unidos mexicanos",0],
    ["Micronesia","fm","Oceania","federated states of micronesia|micronesia, federated states of",0],
    ["Moldova","md","Europe","republic of moldova|moldova, republic of|republica moldova|moldavia",0],
    ["Monaco","mc","Europe","principality of monaco|principauté de monaco",0],
    ["Mongolia","mn","Asia","",0],
    ["Montenegro","me","Europe","crna gora",0],
    ["Montserrat","ms","North America","",0],
    ["Morocco","ma","Africa","kingdom of morocco|al-mamlakah al-maġribiyah",0],
    ["Mozambique","mz","Africa","republic of mozambique|república de moçambique",0],
    ["Myanmar","mm","Asia","republic of the union of myanmar|burma|pyidaunzu thanmăda myăma nainngandaw",0],
    ["Nagorno-Karabakh","","Asia","artsakh|karabakh",0],
    ["Namibia","na","Africa","republic of namibia|namibië",0],
    ["Nauru","nr","Oceania","republic of nauru|naoero|pleasant island|ripublik naoero",0],
    ["Nepal","np","Asia","federal democratic republic of nepal|loktāntrik ganatantra nepāl",0],
    ["Netherlands","nl","Europe","kingdom of the netherlands|holland|nederland|the netherlands|netherland",0],
    ["Netherlands Antilles","","North America","dutch antilles",0],
    ["Netherlands Indies","","Asia","dutch east indies|netherlands east indies",0],
    ["Netherlands Indies (Japanese occupation)","","Asia","netherlands indies nippon|netherlands indies imperial japanese government",0],
    ["New Caledonia","nc","Oceania","",0],
    ["New Caledonia (Institut d’Émission)","nc","Oceania","",0],
    ["New Zealand","nz","Oceania","aotearoa|nz",0],
    ["Nicaragua","ni","North America","republic of nicaragua|república de nicaragua",0],
    ["Niger","ne","Africa","republic of niger|nijar",0],
    ["Nigeria","ng","Africa","federal republic of nigeria|nijeriya|naíjíríà",0],
    ["Niue","nu","Oceania","",0],
    ["Norfolk Island","nf","Oceania","territory of norfolk island|teratri of norf'k ailen",0],
    ["North Korea","kp","Asia","democratic people's republic of korea|dprk|조선민주주의인민공화국|chosŏn minjujuŭi inmin konghwaguk|korea, democratic people's republic of",0],
    ["North Macedonia","mk","Europe","republic of north macedonia|the former yugoslav republic of macedonia|macedonia, the former yugoslav republic of|република северна македонија|macedonia|fyrom",0],
    ["North Vietnam","","Asia","",0],
    ["Northern Cyprus","","Europe","trnc",0],
    ["Northern Ireland","gb-nir","Europe","north ireland|ulster",0],
    ["Northern Mariana Islands","mp","Oceania","commonwealth of the northern mariana islands|sankattan siha na islas mariånas",0],
    ["Norway","no","Europe","kingdom of norway|norge|noreg|kongeriket norge|kongeriket noreg",0],
    ["Oman","om","Asia","sultanate of oman|salṭanat ʻumān",0],
    ["Ottoman Empire","","Asia","ottoman",1],
    ["Pakistan","pk","Asia","islamic republic of pakistan|pākistān|islāmī jumhūriya'eh pākistān",0],
    ["Palau","pw","Oceania","republic of palau|beluu er a belau",0],
    ["Palestine","ps","Asia","state of palestine|palestine, state of|dawlat filasṭin",0],
    ["Panama","pa","North America","republic of panama|república de panamá",0],
    ["Papua New Guinea","pg","Oceania","independent state of papua new guinea|independen stet bilong papua niugini|png",0],
    ["Paraguay","py","South America","republic of paraguay|república del paraguay|tetã paraguái",0],
    ["Peru","pe","South America","republic of peru|república del perú",0],
    ["Philippines","ph","Asia","republic of the philippines|repúblika ng pilipinas|philippine",0],
    ["Philippines (Japanese occupation)","","Asia","japanese occupation of philippines",0],
    ["Pitcairn Islands","pn","Oceania","pitcairn group of islands|pitcairn|pitcairn henderson ducie and oeno islands|pitcairn island",0],
    ["Poland","pl","Europe","republic of poland|rzeczpospolita polska|polska",0],
    ["Portugal","pt","Europe","portuguese republic|portuguesa|república portuguesa",0],
    ["Portuguese Guinea","","Africa","",0],
    ["Portuguese India","","Asia","",0],
    ["Prussia","","Europe","",0],
    ["Puerto Rico","pr","North America","commonwealth of puerto rico|estado libre asociado de puerto rico",0],
    ["Qatar","qa","Asia","state of qatar|dawlat qaṭar",0],
    ["Qatar and Dubai","","Asia","",0],
    ["Republika Srpska","","Europe","serbian republic",0],
    ["Réunion","re","Africa","réunion island|reunion",0],
    ["Rhodesia and Nyasaland","","Africa","",0],
    ["Romania","ro","Europe","rumania|roumania|românia",0],
    ["Ruanda-Urundi","","Africa","",0],
    ["Russia","ru","Europe","russian federation|российская федерация",1],
    ["Rwanda","rw","Africa","republic of rwanda|repubulika y'u rwanda|république du rwanda",0],
    ["Saarland","","Europe","saar",0],
    ["Sahrawi Republic","eh","Africa","western sahara sahrawi",0],
    ["Saint Barthélemy","bl","North America","collectivity of saint barthélemy|st. barthelemy|collectivité de saint-barthélemy",0],
    ["Saint Helena, Ascension and Tristan da Cunha","sh","Africa","saint helena|st. helena, ascension and tristan da cunha|st helena",0],
    ["Saint Kitts and Nevis","kn","North America","federation of saint christopher and nevis|st kitts|st kitts and nevis",0],
    ["Saint Lucia","lc","North America","st lucia",0],
    ["Saint Martin","mf","North America","collectivity of saint martin|collectivité de saint-martin|saint martin (french part)",0],
    ["Saint Pierre and Miquelon","pm","North America","collectivité territoriale de saint-pierre-et-miquelon|st pierre and miquelon",0],
    ["Saint Vincent and the Grenadines","vc","North America","st vincent|saint vincent",0],
    ["Samoa","ws","Oceania","independent state of samoa|malo saʻoloto tutoʻatasi o sāmoa",0],
    ["San Marino","sm","Europe","most serene republic of san marino|republic of san marino|repubblica di san marino",0],
    ["São Tomé and Príncipe","st","Africa","democratic republic of são tomé and príncipe|sao tome and principe|república democrática de são tomé e príncipe|sao tome",0],
    ["Sarawak","","Asia","",0],
    ["Saudi Arabia","sa","Asia","kingdom of saudi arabia|saudi|al-mamlakah al-‘arabiyyah as-su‘ūdiyyah|ksa",0],
    ["Scotland","gb-sct","Europe","scoland",0],
    ["Sealand","","Europe","",0],
    ["Senegal","sn","Africa","republic of senegal|république du sénégal",0],
    ["Serbia","rs","Europe","republic of serbia|srbija|republika srbija|србија|република србија",0],
    ["Serbia and Montenegro","","Europe","",0],
    ["Seychelles","sc","Africa","republic of seychelles|repiblik sesel|république des seychelles",0],
    ["Sierra Leone","sl","Africa","republic of sierra leone",0],
    ["Sikkim","","Asia","",0],
    ["Singapore","sg","Asia","republic of singapore|singapura|republik singapura|新加坡共和国",0],
    ["Sint Maarten","sx","North America","sint maarten (dutch part)|st maarten|sint marten",0],
    ["Slovakia","sk","Europe","slovak republic|slovenská republika",0],
    ["Slovenia","si","Europe","republic of slovenia|republika slovenija",0],
    ["Solomon Islands","sb","Oceania","solomon island|solomon|solmon island",0],
    ["Somalia","so","Africa","federal republic of somalia|aṣ-ṣūmāl|jamhuuriyadda federaalka soomaaliya|jumhūriyyat aṣ-ṣūmāl al-fiderāliyya",0],
    ["Somaliland","","Africa","",0],
    ["South Africa","za","Africa","republic of south africa|suid-afrika|rsa",0],
    ["South Arabia","","Asia","south arabian federation",0],
    ["South Carolina","us","North America","",0],
    ["South Georgia","gs","Antarctica","south georgia and the south sandwich islands",0],
    ["South Korea","kr","Asia","republic of korea|korea, republic of|korea",0],
    ["South Ossetia","","Asia","",0],
    ["South Sudan","ss","Africa","republic of south sudan",0],
    ["South Vietnam","","Asia","",0],
    ["South West Africa","","Africa","",0],
    ["South Yemen","","Asia","yemen democratic republic",0],
    ["Spain","es","Europe","kingdom of spain|reino de españa|espana",0],
    ["Sri Lanka","lk","Asia","democratic socialist republic of sri lanka|ilaṅkai|ceylon",0],
    ["Straits Settlements","","Asia","",0],
    ["Sudan","sd","Africa","republic of the sudan|jumhūrīyat as-sūdān",0],
    ["Suriname","sr","South America","republic of suriname|sarnam|sranangron|republiek suriname",0],
    ["Svalbard and Jan Mayen","sj","Europe","svalbard og jan mayen|svalbard and jan mayen islands",0],
    ["Sweden","se","Europe","kingdom of sweden|konungariket sverige|sverige",0],
    ["Switzerland","ch","Europe","swiss confederation|schweiz|suisse|svizzera|svizra|swiss|helvetia",0],
    ["Syria","sy","Asia","syrian arab republic|al-jumhūrīyah al-ʻarabīyah as-sūrīyah",0],
    ["Taiwan","tw","Asia","republic of china (taiwan)|táiwān|republic of china|中華民國|zhōnghuá mínguó|chinese taipei|formosa",0],
    ["Tajikistan","tj","Asia","republic of tajikistan|toçikiston|ҷумҳурии тоҷикистон|çumhuriyi toçikiston",0],
    ["Tanzania","tz","Africa","united republic of tanzania|tanzania, united republic of|jamhuri ya muungano wa tanzania",0],
    ["Tatarstan","","Europe","",0],
    ["Thailand","th","Asia","kingdom of thailand|prathet|thai|ราชอาณาจักรไทย|ratcha anachak thai|siam",0],
    ["Tibet","","Asia","",0],
    ["Timor","","Asia","portuguese timor",0],
    ["Timor-Leste","tl","Asia","democratic republic of timor-leste|east timor|timor|república democrática de timor-leste|repúblika demokrátika timór-leste|timór lorosa'e|timor lorosae|timor leste",0],
    ["Togo","tg","Africa","togolese republic|togolese|république togolaise",0],
    ["Tokelau","tk","Oceania","tokelau island",0],
    ["Tonga","to","Oceania","kingdom of tonga",0],
    ["Transnistria","","Europe","pridnestrovie|transdniestria",0],
    ["Trinidad and Tobago","tt","North America","republic of trinidad and tobago",0],
    ["Tunisia","tn","Africa","tunisian republic|republic of tunisia|al-jumhūriyyah at-tūnisiyyah",0],
    ["Turkey","tr","Asia","türkiye|republic of türkiye|turkiye|republic of turkey|türkiye cumhuriyeti",1],
    ["Turkmenistan","tm","Asia","",0],
    ["Turks and Caicos Islands","tc","North America","",0],
    ["Tuvalu","tv","Oceania","",0],
    ["Uganda","ug","Africa","republic of uganda|jamhuri ya uganda",0],
    ["Ukraine","ua","Europe","ukrayina",0],
    ["United Arab Emirates","ae","Asia","emirates|uae|u.a.e|dubai|abu dhabi",0],
    ["United Kingdom","gb","Europe","united kingdom of great britain and northern ireland|great britain|uk|britain|british|united kingdom of great britain|u.k",0],
    ["United States","us","North America","united states of america|usa|u.s.a|america|us dollar",0],
    ["United States Minor Outlying Islands","um","North America","",0],
    ["United States Virgin Islands","vi","North America","virgin islands of the united states|virgin islands, u.s.",0],
    ["Uruguay","uy","South America","oriental republic of uruguay|república oriental del uruguay",0],
    ["USSR","","Asia","soviet union|cccp|soviet|russia ussr",1],
    ["Uzbekistan","uz","Asia","republic of uzbekistan|o‘zbekiston respublikasi|ўзбекистон республикаси",0],
    ["Vanuatu","vu","Oceania","republic of vanuatu|ripablik blong vanuatu|république de vanuatu|new hebrides",0],
    ["Vatican City","va","Europe","vatican city state|holy see (vatican city state)|vatican|stato della città del vaticano|holy see",0],
    ["Venezuela","ve","South America","bolivarian republic of venezuela|venezuela, bolivarian republic of|república bolivariana de venezuela",0],
    ["Vietnam","vn","Asia","socialist republic of vietnam|cộng hòa xã hội chủ nghĩa việt nam|viet nam",0],
    ["Wales","gb-wls","Europe","",0],
    ["Wallis and Futuna","wf","Oceania","territory of the wallis and futuna islands|territoire des îles wallis et futuna",0],
    ["West African States","","Africa","bceao|west african cfa|wamu",0],
    ["Western Sahara","eh","Africa","sahrawi arab democratic republic|taneẓroft tutrimt",0],
    ["Yemen","ye","Asia","republic of yemen|yemeni republic|al-jumhūriyyah al-yamaniyyah",0],
    ["Yemen Arab Republic","","Asia","north yemen",0],
    ["Yugoslavia","","Europe","jugoslavija",0],
    ["Zambia","zm","Africa","republic of zambia|northern rhodesia",0],
    ["Zanzibar","","Africa","",0],
    ["Zimbabwe","zw","Africa","republic of zimbabwe|rhodesia|southern rhodesia",0]
  ];

  PVC.CONTINENTS = ['Africa', 'Antarctica', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];

  /** Lower-case, no accents, no punctuation, no leading "the". */
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[.'\u2018\u2019]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/\bst\b/g, 'saint').trim().replace(/^the /, '');
  }
  PVC.norm = norm;

  const ATLAS = new Map();   // name -> record
  const KEYS  = new Map();   // normalised name or alias -> record
  ROWS.forEach(([name, flag, continent, aliases, either]) => {
    ATLAS.set(name, { name, flag, continent, either: !!either, aliases: aliases ? aliases.split('|') : [] });
  });
  ATLAS.forEach(c => KEYS.set(norm(c.name), c));                    // real names win over aliases
  ATLAS.forEach(c => c.aliases.forEach(a => { const k = norm(a); if (k && !KEYS.has(k)) KEYS.set(k, c); }));

  PVC.countryNames = () => [...ATLAS.keys()];
  PVC.countryInfo  = name => ATLAS.get(name) || null;

  /** Edit distance that counts a swapped pair of letters as one slip. */
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        row[j] = Math.min(p[j] + 1, row[j - 1] + 1, p[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
      }
      p2 = p; p = row;
    }
    return p[b.length];
  }

  /**
   * Work out which country a piece of typed text means.
   * how: 'exact' | 'alias' | 'spelling' | 'existing' (only in your collection) | 'unknown'
   */
  PVC.resolveCountry = function (text) {
    const raw = String(text || '').trim();
    const key = norm(raw);
    if (!key) return { name: '', how: 'unknown' };
    const hit = (c, how) => ({ name: c.name, how: c.name === raw ? 'exact' : how });

    const own = PVC.getItems().filter(i => norm(i.country) === key);
    const kept = own.find(i => i.countryAsTyped);        // you chose to keep this spelling
    if (kept) return { name: kept.country, how: 'existing' };

    if (KEYS.has(key)) return hit(KEYS.get(key), 'alias');

    // "England [Great Britain]" or "Chile 2,5,10 set": drop brackets, then anything from the first number on.
    for (const cut of [raw.replace(/[[(].*?[\])]/g, ' '), raw.replace(/[[(].*$/, ' ').replace(/[\s,:;-]*\d.*$/, '')]) {
      const k = norm(cut);
      if (k && KEYS.has(k)) return hit(KEYS.get(k), 'alias');
    }

    // Small spelling slips. Only when one country is clearly the closest.
    if (key.length >= 4) {
      const max = key.length <= 6 ? 1 : 2;
      let best = max + 1, found = new Set();
      KEYS.forEach((c, k) => {
        if (k.length < 4 || k[0] !== key[0]) return;
        const d = distance(key, k, max);
        if (d < best) { best = d; found = new Set([c]); } else if (d === best && d <= max) found.add(c);
      });
      if (found.size === 1) return hit([...found][0], 'spelling');
    }
    // A name you have used before that is not in the list (fantasy notes and the like).
    if (own.length) return { name: own[0].country, how: 'existing' };
    return { name: raw, how: 'unknown' };
  };

  /**
   * Continent for a country name.
   * The list decides, except where a country spans two continents or is not
   * in the list: there, whatever you used most in earlier entries wins.
   */
  PVC.continentFor = function (name) {
    const c = ATLAS.get(name);
    if (c && c.continent && !c.either) return c.continent;
    const votes = {};
    PVC.getItems().forEach(i => { if (i.country === name && i.continent) votes[i.continent] = (votes[i.continent] || 0) + 1; });
    const mine = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
    return mine || (c && c.continent) || '';
  };

  /** Suggestions while typing: countries already in the collection come first. */
  PVC.suggestCountries = function (text, limit) {
    const q = norm(text);
    const counts = PVC.countBy('country');
    const pool = new Map([...ATLAS.values()].map(c => [c.name, [norm(c.name), ...c.aliases.map(norm)]]));
    Object.keys(counts).forEach(n => { if (!pool.has(n)) pool.set(n, [norm(n)]); });
    const out = [];
    pool.forEach((keys, name) => {
      let score = 0;
      if (!q) score = counts[name] ? 1 : 0;
      else if (keys[0] === q) score = 6;
      else if (keys.includes(q)) score = 5;
      else if (keys[0].startsWith(q)) score = 4;
      else if (keys[0].split(' ').some(w => w.startsWith(q))) score = 3;
      else if (keys.some(k => k.startsWith(q))) score = 2;
      if (score) out.push({ name, score, count: counts[name] || 0 });
    });
    out.sort((a, b) => b.score - a.score || !!b.count - !!a.count || a.name.localeCompare(b.name));
    if (!out.length && q) { const r = PVC.resolveCountry(text); if (r.how === 'spelling') out.push({ name: r.name, count: counts[r.name] || 0 }); }
    return out.slice(0, limit || 8);
  };

  /** Flag markup. Drawn from files because Windows does not show flag emoji. */
  PVC.flag = function (name) {
    const c = ATLAS.get(name);
    if (c && c.flag) return `<img class="flag" src="${PVC.BASE}assets/flags/${c.flag}.svg" alt="" loading="lazy">`;
    return '<span class="flag flag--none" aria-hidden="true"></span>';
  };

  // ── Descriptions from earlier entries ───────────────────────
  // Text about one particular coin or note should not be copied onto another.
  const ONE_ITEM = /\b(this|these) (\w+ )?(coins?|notes?|banknotes?)\b|\bcoin from\b|composition|\bstruck\b|your image|you are viewing|banknotes? (featuring|issued)|portrait\b/i;

  /**
   * Every description already used for a country, best first.
   * general = talks about the country, so it is safe to fill in automatically.
   */
  PVC.descriptionsFor = function (name, except) {
    const c = ATLAS.get(name);
    const names = [norm(name), ...(c ? c.aliases.map(norm) : [])].filter(k => k.length > 3);
    const groups = new Map();
    PVC.getItems().forEach(i => {
      const text = (i.description || '').trim();
      if (i.country !== name || i === except || !text) return;
      const g = groups.get(text) || { text, uses: 0, last: '' };
      g.uses++; if ((i.addedOn || '') > g.last) g.last = i.addedOn;
      groups.set(text, g);
    });
    return [...groups.values()].map(g => {
      const opening = ' ' + norm(g.text.slice(0, 60)) + ' ';
      g.general = !ONE_ITEM.test(g.text) && names.some(k => opening.includes(' ' + k + ' '));
      return g;
    }).sort((a, b) => b.general - a.general || b.uses - a.uses || b.last.localeCompare(a.last));
  };
  PVC.generalDescription = (name, except) => { const d = PVC.descriptionsFor(name, except)[0]; return d && d.general ? d.text : ''; };

})(window.PVCollection);
