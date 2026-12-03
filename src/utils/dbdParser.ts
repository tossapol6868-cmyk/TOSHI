export interface DbdEntityResult {
  companyName: string;
  juristicId?: string;
  businessType?: string;
  address?: string;
  phone?: string;
  status?: string;
  registeredCapital?: string;
  sourceUrl?: string;
  sourceTitle?: string;
}

/**
 * Deterministic parser for text copied from DBD DataWarehouse+ (https://datawarehouse.dbd.go.th/)
 */
export function parseDbdCopiedText(rawText: string): DbdEntityResult | null {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return null;

  const lines = normalized
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  let companyName = '';
  let juristicId = '';
  let businessType = '';
  let address = '';
  let phone = '';
  let status = '';
  let registeredCapital = '';

  const extractAfterColonOrNextLine = (idx: number, labelPattern: RegExp): string => {
    const line = lines[idx];
    const match = line.match(labelPattern);
    if (!match) return '';
    const remainder = line.slice(match[0].length).replace(/^[:：\-\s]+/, '').trim();
    if (remainder) return remainder;
    if (idx + 1 < lines.length) {
      return lines[idx + 1].trim();
    }
    return '';
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Juristic ID (13 digits)
    if (!juristicId) {
      const idMatch = line.match(/(?:เลขทะเบียนนิติบุคคล|เลขที่นิติบุคคล|เลขทะเบียน|เลขประจำตัวผู้เสียภาษี)\s*[:：]?\s*(\d{13})/);
      if (idMatch) {
        juristicId = idMatch[1];
      } else {
        const bare13 = line.match(/\b(\d{13})\b/);
        if (bare13) juristicId = bare13[1];
      }
    }

    // Company name
    if (!companyName) {
      const val = extractAfterColonOrNextLine(
        i,
        /^(?:ชื่อนิติบุคคล|ชื่อบริษัท|ชื่อผู้ประกอบการ|ชื่อสถานประกอบการ)/
      );
      if (val && !/^\d{13}$/.test(val)) {
        companyName = val;
      }
    }

    // Status
    if (!status) {
      const val = extractAfterColonOrNextLine(i, /^(?:สถานะนิติบุคคล|สถานะ)/);
      if (val) status = val;
    }

    // Registered capital
    if (!registeredCapital) {
      const val = extractAfterColonOrNextLine(i, /^(?:ทุนจดทะเบียน)/);
      if (val) registeredCapital = val;
    }

    // Business Type / TSIC
    if (!businessType) {
      const val = extractAfterColonOrNextLine(
        i,
        /^(?:ประเภทธุรกิจที่ส่งงบการเงินปีล่าสุด|ประเภทธุรกิจ|หมวดธุรกิจ|กลุ่มธุรกิจ|วัตถุประสงค์|ลักษณะธุรกิจ)/
      );
      if (val && !val.startsWith('http')) {
        // Strip leading TSIC code like "49329 " if followed by Thai description
        businessType = val.replace(/^\d{4,6}\s*[-:]?\s*/, '').trim() || val;
      }
    }

    // Address
    if (!address) {
      const val = extractAfterColonOrNextLine(
        i,
        /^(?:ที่ตั้งสำนักงานแห่งใหญ่|ที่ตั้งสำนักงานใหญ่|ที่ตั้ง|สถานที่ตั้ง)/
      );
      if (val) {
        address = val;
      }
    }

    // Phone
    if (!phone) {
      const val = extractAfterColonOrNextLine(i, /^(?:เบอร์โทรศัพท์|โทรศัพท์|โทร\.?|เบอร์โทร)/);
      if (val) {
        phone = val;
      } else {
        const telMatch = line.match(/(?:0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4})/);
        if (telMatch && !/เลขทะเบียน/.test(line)) {
          phone = telMatch[0];
        }
      }
    }
  }

  // Fallback for Company Name: detect Thai legal entity naming patterns
  if (!companyName) {
    for (const line of lines) {
      const entityMatch = line.match(
        /((?:บริษัท\s+.+?\s+จำกัด(?:\s*\(มหาชน\))?)|(?:ห้างหุ้นส่วนจำกัด\s+.+)|(?:ห้างหุ้นส่วนสามัญนิติบุคคล\s+.+)|(?:บมจ\.\s*.+)|(?:บจก\.\s*.+)|(?:หจก\.\s*.+))/
      );
      if (entityMatch) {
        companyName = entityMatch[1].trim();
        break;
      }
    }
  }

  if (!companyName && !juristicId && !address && !businessType) {
    return null;
  }

  return {
    companyName,
    juristicId: juristicId || undefined,
    businessType: businessType || undefined,
    address: address || undefined,
    phone: phone || undefined,
    status: status || undefined,
    registeredCapital: registeredCapital || undefined,
    sourceUrl: 'https://datawarehouse.dbd.go.th/',
    sourceTitle: 'ข้อมูลที่นำเข้าจาก DBD DataWarehouse+',
  };
}
