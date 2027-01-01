export const store = Object.freeze({
  name: 'Hijab House BD',
  banglaName: 'হিজাব হাউজ বিডি',
  tagline: 'আভিজাত্য • শালীনতা • আত্মবিশ্বাস',
  currency: 'BDT',
  contact: { phone: '', whatsapp: '', facebook: '', wholesale: '' },
  deliveryAreas: [
    { id: 'dhaka', name: 'ঢাকার ভিতরে', charge: null },
    { id: 'outside', name: 'ঢাকার বাইরে', charge: null },
  ],
})

export const money = (amount) => `৳${Number(amount).toLocaleString('en-BD')}`
export const categoryName = (category) => category?.bangla?.trim() || category?.name
