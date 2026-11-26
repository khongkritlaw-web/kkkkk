export interface ProvinceGroup {
  name: string;
  orgs: string[];
}

export const PROVINCES: ProvinceGroup[] = [
  {
    name: 'สงขลา',
    orgs: [
      'อบต.สะพานไม้แก่น อ.จะนะ',
      'ทต.นาทวี อ.นาทวี',
      'อบต.ประกอบ อ.นาทวี',
    ],
  },
  {
    name: 'ยะลา',
    orgs: [
      'อบต.บ้านแหร อ.ธารโต',
      'อบต.แม่หวาด อ.ธารโต',
      'ทต.ธารน้ำทิพย์ อ.เบตง',
      'อบต.ตาเนาะแมเราะ อ.เบตง',
      'อบต.อัยเยอร์เวง อ.เบตง',
      'อบต.ตาเซะ อ.เมืองยะลา',
      'อบต.ตาซี อ.ยะหา',
      'ทต.บาลอ อ.รามัน',
      'อบต.ตะโละหะลอ อ.รามัน',
    ],
  },
  {
    name: 'พัทลุง',
    orgs: ['ทต.ทะเลน้อย อ.ควนขนุน'],
  },
  {
    name: 'ปัตตานี',
    orgs: ['อบต.แหลมโพธิ์ อ.ยะรัง'],
  },
  {
    name: 'นราธิวาส',
    orgs: [
      'ทม.ตากใบ อ.ตากใบ',
      'อบต.ศาลาใหม่ อ.ตากใบ',
      'อบจ.นราธิวาส อ.เมืองนราธิวาส',
      'อบต.มะนังตายอ อ.เมืองนราธิวาส',
      'อบต.บองอ อ.ระแงะ',
      'อบต.รือเสาะออก อ.รือเสาะ',
    ],
  },
  {
    name: 'ตรัง',
    orgs: [
      'อบต.กันตังใต้ อ.กันตัง',
      'อบต.วังวน อ.กันตัง',
      'อบต.เขาไพร อ.รัษฎา',
      'ทต.วังวิเศษ อ.วังวิเศษ',
      'อบต.ท่าสะบ้า อ.วังวิเศษ',
      'อบต.วังมะปราง อ.วังวิเศษ',
      'อบต.กะลาเส อ.สิเกา',
      'อบต.เขาไม้แก้ว อ.สิเกา',
      'อบต.บ่อหิน อ.สิเกา',
      'อบต.ไม้ฝาด อ.สิเกา',
      'ทต.หาดสำราญ อ.หาดสำราญ',
    ],
  },
];

export const ORDERS: number[] = [
  28, 29, 30, 31, 32, 33,
  ...Array.from({length: 59 - 35 + 1}, (_, i) => 35 + i),
];

export const TOTAL_SLOTS = ORDERS.length; // 31

export const ORG_TYPES: Record<string, string> = {
  'อบต.': 'องค์การบริหารส่วนตำบล',
  'ทต.': 'เทศบาลตำบล',
  'ทม.': 'เทศบาลเมือง',
  'อบจ.': 'องค์การบริหารส่วนจังหวัด',
};

export interface ParsedOrgInfo {
  shortName: string;
  prefix: string;
  kind: string;
  fullName: string;
  amphoe: string;
  province: string;
}

export function parseOrgInfo(org: string, province: string): ParsedOrgInfo {
  const parts = org.trim().split(/\s+/);
  const shortPart = parts[0] || org;
  const amphoe = parts.slice(1).join(' ') || '-';
  const prefix = Object.keys(ORG_TYPES).find((k) => shortPart.startsWith(k)) || '';
  const kind = ORG_TYPES[prefix] || 'หน่วยงาน';
  const fullName = prefix ? kind + shortPart.slice(prefix.length) : org;
  return {
    shortName: org,
    prefix: prefix || 'หน่วยงาน',
    kind,
    fullName,
    amphoe,
    province,
  };
}

export function buildGoogleMapsSearchUrl(org: string, province: string): string {
  const info = parseOrgInfo(org, province);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${info.fullName} ${info.amphoe} จังหวัด${province} ประเทศไทย`
  )}`;
}
