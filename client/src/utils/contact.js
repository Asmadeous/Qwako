// The owner's public contact details, shown in the footer. Leave a value
// empty ('') to hide it. Links are full addresses; numbers are written as
// guests should see them, with the country code (+254 ...).
export const CONTACT = {
  phone: '',
  whatsapp: '',
  facebook: '',
  instagram: '',
  tiktok: '',
};

// "+254 712 345 678" -> "+254712345678", for tel: and WhatsApp links.
export const dialable = (number) => number.replace(/[^+\d]/g, '');
