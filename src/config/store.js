export const store = Object.freeze({
  name: 'Hijab House BD',
  banglaName: 'হিজাব হাউজ বিডি',
  tagline: 'Elegance • Modesty • Confidence',
  currency: 'BDT',
  contact: { phone: '', whatsapp: '', facebook: '', wholesale: '' },
  deliveryAreas: [
    { id: 'dhaka', name: 'ঢাকার ভিতরে', charge: null },
    { id: 'outside', name: 'ঢাকার বাইরে', charge: null },
  ],
})

export const money = (amount) => `৳${Number(amount).toLocaleString('en-BD')}`
