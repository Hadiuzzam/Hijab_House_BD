function phoneDigits(value) {
  const formatted = String(value || '').trim()
  if (!/^\+?[\d\s()-]+$/.test(formatted)) return ''
  let digits = formatted.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (/^01[3-9]\d{8}$/.test(digits)) digits = '88' + digits
  return /^[1-9]\d{6,14}$/.test(digits) ? digits : ''
}

function displayPhone(digits) {
  const local = /^88(01[3-9]\d{2})(\d{6})$/.exec(digits)
  return local ? local[1] + '-' + local[2] : '+' + digits
}

export function whatsappUrl(value) {
  const digits = phoneDigits(value)
  return digits ? 'https://wa.me/' + digits : ''
}

function facebookUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      /^(?:www\.|m\.)?facebook\.com$/.test(url.host) &&
      !url.username && !url.password && /[^/]/.test(url.pathname)
      ? url.href
      : ''
  } catch {
    return ''
  }
}

export function businessContact(settings) {
  const { contact, address } = settings
  const phone = phoneDigits(contact.phone)
  const whatsapp = phoneDigits(contact.whatsapp)
  const supportLines = (contact.support || '').split(/\r?\n/)
  const email = supportLines
    .map((line) => /^email:\s*([a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,})\s*$/i.exec(line.trim())?.[1])
    .find(Boolean)
  const coordinates = supportLines
    .map((line) => /^map coordinates:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/i.exec(line.trim()))
    .find((match) => match && Math.abs(Number(match[1])) <= 90 && Math.abs(Number(match[2])) <= 180)

  return {
    phone: phone ? displayPhone(phone) : '',
    phoneHref: phone ? 'tel:+' + phone : '',
    whatsapp: whatsapp ? displayPhone(whatsapp) : '',
    whatsappHref: whatsappUrl(contact.whatsapp),
    facebookHref: facebookUrl(contact.facebook),
    email,
    emailHref: email ? 'mailto:' + email : '',
    address,
    mapHref: coordinates
      ? 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(coordinates.slice(1).join(','))
      : '',
    support: supportLines.filter((line) => !/^\s*(email|map coordinates):/i.test(line)).join('\n').trim(),
  }
}
