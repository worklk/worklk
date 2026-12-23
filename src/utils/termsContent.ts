export type TermsLanguage = 'en' | 'si' | 'ta';

export interface TermsSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface TermsDocument {
  lang: TermsLanguage;
  tabLabel: string;
  title: string;
  sections: TermsSection[];
  closing: string;
  agreeCheckboxLabel: string;
}

export const TERMS_DOCUMENTS: Record<TermsLanguage, TermsDocument> = {
  en: {
    lang: 'en',
    tabLabel: 'English',
    title: 'Terms of Use & Limitation of Liability',
    sections: [
      {
        heading: 'Platform Role Only',
        body: 'WorkLK acts strictly as an online platform to connect customers ("Users") with independent service providers ("Workers") across Sri Lanka—including drivers, electricians, plumbers, technicians, cleaners, carpenters, masons, and gardeners. We are not a service contractor, transport service, employment agency, or employer. Workers listed on this app are independent individuals and are not employees, agents, or representatives of WorkLK.',
      },
      {
        heading: 'No Warranty or Guarantee',
        body: 'While Workers may submit copies of their National Identity Card (NIC), driving license, or trade certificates during registration, WorkLK does not provide any warranty, guarantee, or assurance regarding the identity, background, character, workmanship, technical skill, driving ability, safety, or reliability of any Worker or User.',
      },
      {
        heading: 'Zero Liability',
        body: 'WorkLK and its developers/owners shall not be held legally or financially responsible for any property or vehicle damages, electrical/plumbing faults, poor workmanship, road accidents, mechanical issues, traffic fines, theft, loss of property, personal injury, death, misconduct, or payment disputes arising between a User and a Worker before, during, or after any service or trip.',
      },
      {
        heading: 'Assumption of Risk',
        body: 'All service arrangements, price negotiations, home visits, and trips are undertaken strictly at the sole risk of the User and the Worker.',
        bullets: [
          "Users are solely responsible for verifying the Worker's original NIC (and original Driving License & vehicle insurance coverage when hiring a Driver) and agreeing on scope and LKR charges before work begins.",
          'Workers are solely responsible for ensuring safe working conditions, verifying legal vehicle documents (Revenue License, Insurance) when driving, and confirming payment terms before starting any job.',
        ],
      },
    ],
    closing:
      'By registering or using WorkLK, you confirm that you have read, understood, and fully agree to these terms.',
    agreeCheckboxLabel:
      'I have read, understood, and fully agree to the WorkLK Terms of Use & Limitation of Liability.',
  },
  si: {
    lang: 'si',
    tabLabel: 'සිංහල',
    title: 'භාවිත කිරීමේ කොන්දේසි සහ වගකීමෙන් නිදහස් වීමේ ප්‍රකාශය',
    sections: [
      {
        heading: 'වේදිකාවේ කාර්යභාරය',
        body: 'WorkLK යනු සේවා අවශ්‍ය පාරිභෝගිකයන් ("පරිශීලකයන්") සහ ස්වාධීන සේවා සපයන්නන් ("සේවකයන්" — රියදුරන්, විදුලි කාර්මිකයන්, ජලනල කාර්මිකයන්, AC/උපකරණ කාර්මිකයන්, වඩු/මේසන්වරුන්, පිරිසිදු කරන්නන් සහ උද්‍යාන සේවකයන් ඇතුළුව) එකිනෙකා සමඟ සම්බන්ධ කරන තාක්ෂණික මාධ්‍යයක් පමණි. අප කොන්ත්‍රාත් ආයතනයක්, ප්‍රවාහන ආයතනයක් හෝ රැකියා නියෝජිතායතනයක් නොවන අතර, මෙහි ලියාපදිංචි වන සේවකයන් අපගේ සේවකයන් හෝ නියෝජිතයන් නොවේ.',
      },
      {
        heading: 'කිසිදු සහතිකයක් හෝ වගකීමක් නොමැති බව',
        body: 'ලියාපදිංචි වීමේදී ජාතික හැඳුනුම්පත (NIC), රියදුරු බලපත්‍රය හෝ වෙනත් වෘත්තීය සහතික ඉදිරිපත් කළද, කිසිදු සේවකයෙකුගේ හෝ පරිශීලකයෙකුගේ අනන්‍යතාවය, පසුබිම, චරිතය, වැඩ හැකියාව, ආරක්ෂාව හෝ විශ්වාසනීයත්වය පිළිබඳව WorkLK විසින් කිසිදු වගකීමක් හෝ සහතිකයක් (Warranty) ලබා නොදේ.',
      },
      {
        heading: 'වගකීමෙන් සම්පූර්ණයෙන් නිදහස් වීම',
        body: 'සේවාවකට හෝ ගමනකට පෙර, අතරතුර හෝ පසුව පරිශීලකයා සහ සේවකයා අතර සිදුවන කිසිදු දේපළ හෝ වාහන හානියක්, විදුලි/ජලනල දෝෂයක්, රිය අනතුරක්, සොරකමක්, දේපළ අලාභයක්, දඩ මුදලක්, ශාරීරික හානියක්, ජීවිත හානියක් හෝ මුදල් ගනුදෙනු පිළිබඳ ගැටලුවක් සම්බන්ධයෙන් WorkLK හෝ එහි නිර්මාතෘවරුන් කිසිදු නීතිමය හෝ මූල්‍යමය වගකීමක් දරන්නේ නැත.',
      },
      {
        heading: 'පෞද්ගලික අවදානම සහ වගකීම',
        body: 'මෙම යෙදුම හරහා සම්බන්ධ වන දෙපාර්ශ්වයම සියලු සේවා, ගනුදෙනු සහ ගමන් සිදු කරන්නේ සම්පූර්ණයෙන්ම තම පෞද්ගලික අවදානම මතය.',
        bullets: [
          'වැඩ ආරම්භ කිරීමට හෝ වාහනය භාර දීමට පෙර සේවකයාගේ මුල් ජාතික හැඳුනුම්පත (Original NIC) — සහ රියදුරෙකු නම් මුල් රියදුරු බලපත්‍රය හා රක්ෂණ ආවරණය — පරීක්ෂා කර ගාස්තු එකඟ කරගැනීම පරිශීලකයාගේ සම්පූර්ණ වගකීමකි.',
          'ආරක්ෂිතව සේවාව සැපයීම, රිය පැදවීමේදී වාහනයේ වලංගු ආදායම් බලපත්‍රය හා රක්ෂණ සහතිකය පරීක්ෂා කිරීම සහ ගාස්තු කොන්දේසි තහවුරු කරගැනීම සේවකයාගේ සම්පූර්ණ වගකීමකි.',
        ],
      },
    ],
    closing:
      'WorkLK යෙදුමේ ලියාපදිංචි වීමෙන් හෝ එය භාවිතා කිරීමෙන්, ඔබ ඉහත සියලුම කොන්දේසි කියවා තේරුම් ගෙන ඒවාට සම්පූර්ණයෙන්ම එකඟ වන බව තහවුරු කරයි.',
    agreeCheckboxLabel:
      'මම ඉහත WorkLK භාවිත කිරීමේ කොන්දේසි සහ වගකීමෙන් නිදහස් වීමේ ප්‍රකාශය කියවා සම්පූර්ණයෙන්ම එකඟ වෙමි.',
  },
  ta: {
    lang: 'ta',
    tabLabel: 'தமிழ்',
    title: 'பயன்பாட்டு விதிமுறைகள் மற்றும் பொறுப்புத் துறப்பு',
    sections: [
      {
        heading: 'தளத்தின் பங்கு',
        body: 'WorkLK என்பது வாடிக்கையாளர்களையும் ("பயனர்கள்") சுயாதீன சேவை வழங்குநர்களையும் ("பணியாளர்கள்" — சாரதிகள், மின்சார வல்லுநர்கள், பிளம்பர்கள், ஏசி/உபகரண பழுதுபார்ப்பாளர்கள், தச்சர்கள்/கொத்தனார்கள், வீட்டு சுத்திகரிப்பாளர்கள் மற்றும் தோட்டக்கலைஞர்கள் உட்பட) இணைக்கும் ஒரு தொழில்நுட்பத் தளம் மட்டுமே ஆகும். நாங்கள் ஒரு சேவை ஒப்பந்த நிறுவனம், போக்குவரத்து சேவை அல்லது வேலைவாய்ப்பு முகவர் அல்ல. இதில் பதிவு செய்யும் பணியாளர்கள் எமது ஊழியர்களோ பிரதிநிதிகளோ அல்லர்.',
      },
      {
        heading: 'எந்தவொரு உத்தரவாதமும் இல்லை',
        body: 'பதிவின் போது தேசிய அடையாள அட்டை (NIC), சாரதி அனுமதிப்பத்திரம் அல்லது தொழில் சான்றிதழ்கள் சமர்ப்பிக்கப்பட்டாலும், எந்தவொரு பணியாளர் அல்லது பயனரின் அடையாளம், பின்னணி, நடத்தை, வேலைத் தரம், பாதுகாப்பு அல்லது நம்பகத்தன்மை குறித்து WorkLK எந்தவொரு உத்தரவாதமும் (Warranty) வழங்காது.',
      },
      {
        heading: 'பொறுப்பிலிருந்து முழுமையான விலக்கு',
        body: 'எந்தவொரு சேவை அல்லது பயணத்திற்கு முன்னர், போது அல்லது பின்னர் பயனர் மற்றும் பணியாளருக்கு இடையில் ஏற்படும் சொத்து அல்லது வாகன சேதம், மின்/குழாய் கோளாறு, வீதி விபத்து, திருட்டு, சொத்து இழப்பு, அபராதம், உடல் காயம், உயிர் இழப்பு அல்லது பணப் பரிவர்த்தனை தொடர்பான பிரச்சினைகளுக்கு WorkLK அல்லது அதன் உருவாக்குநர்கள் எந்தவொரு சட்ட அல்லது நிதி பொறுப்பையும் ஏற்க மாட்டார்கள்.',
      },
      {
        heading: 'தனிப்பட்ட பொறுப்பு',
        body: 'இந்த செயலியின் மூலம் இணைந்து கொள்ளும் இரு தரப்பினரும் அனைத்து சேவை ஒப்பந்தங்களையும் பயணங்களையும் முழுமையாகத் தமது சொந்தப் பொறுப்பிலேயே மேற்கொள்கின்றனர்.',
        bullets: [
          'வேலை தொடங்குவதற்கு அல்லது வாகனத்தை ஒப்படைப்பதற்கு முன்னர் பணியாளரின் அசல் தேசிய அடையாள அட்டை (NIC) — சாரதியாக இருந்தால் அசல் சாரதி அனுமதிப்பத்திரம் மற்றும் காப்புறுதி — ஆகியவற்றைச் சரிபார்த்து கட்டணத்தை உறுதிப்படுத்துவது பயனரின் முழுப் பொறுப்பாகும்.',
          'பாதுகாப்பான பணிச்சூழலை உறுதிப்படுத்துவது, வாகனம் ஓட்டுவதற்கு முன்னர் வருமான அனுமதிப்பத்திரம் மற்றும் காப்புறுதி ஆவணங்களைச் சரிபார்ப்பது மற்றும் கட்டண விதிமுறைகளை உறுதிப்படுத்துவது பணியாளரின் முழுப் பொறுப்பாகும்.',
        ],
      },
    ],
    closing:
      'WorkLK செயலியில் பதிவு செய்வதன் மூலம் அல்லது இதனைப் பயன்படுத்துவதன் மூலம், மேற்கண்ட அனைத்து நிபந்தனைகளையும் நீங்கள் படித்துப் புரிந்துகொண்டு முழுமையாக ஏற்றுக்கொள்கிறீர்கள் என்பதை உறுதிப்படுத்துகிறீர்கள்.',
    agreeCheckboxLabel:
      'மேற்கண்ட WorkLK பயன்பாட்டு விதிமுறைகள் மற்றும் பொறுப்புத் துறப்பை படித்து முழுமையாக ஏற்றுக்கொள்கிறேன்.',
  },
};

export const TERMS_LANGUAGES: TermsLanguage[] = ['en', 'si', 'ta'];
