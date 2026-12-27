// [English, Hindi]. Short everyday words for quick games, and stations for the express.
export const WORDS = [
  ['mango', 'आम'], ['peacock', 'मोर'], ['river', 'नदी'], ['rain', 'बारिश'], ['tea', 'चाय'], ['kite', 'पतंग'], ['elephant', 'हाथी'], ['lotus', 'कमल'], ['bazaar', 'बाजार'], ['spice', 'मसाला'],
  ['lamp', 'दीपक'], ['rose', 'गुलाब'], ['mountain', 'पहाड़'], ['book', 'किताब'], ['sun', 'सूरज'], ['coconut', 'नारियल'], ['festival', 'त्योहार'], ['temple', 'मंदिर'], ['tiger', 'बाघ'], ['moon', 'चाँद'],
  ['village', 'गाँव'], ['farmer', 'किसान'], ['school', 'पाठशाला'], ['friend', 'दोस्त'], ['music', 'संगीत'], ['dance', 'नृत्य'], ['colour', 'रंग'], ['sweet', 'मिठाई'], ['bread', 'रोटी'], ['milk', 'दूध'],
  ['road', 'सड़क'], ['forest', 'जंगल'], ['bird', 'चिड़िया'], ['window', 'खिड़की'], ['door', 'दरवाजा'], ['clock', 'घड़ी'], ['letter', 'चिट्ठी'], ['story', 'कहानी'], ['dream', 'सपना'], ['garden', 'बगीचा'],
  ['winter', 'सर्दी'], ['summer', 'गर्मी'], ['potato', 'आलू'], ['onion', 'प्याज'], ['sugar', 'चीनी'], ['salt', 'नमक'], ['water', 'पानी'], ['cloud', 'बादल'], ['star', 'तारा'], ['ocean', 'सागर'],
  ['drum', 'ढोल'], ['flute', 'बाँसुरी'], ['saffron', 'केसर'], ['turmeric', 'हल्दी'], ['cricket', 'खेल'], ['victory', 'जीत'], ['courage', 'साहस'], ['freedom', 'आजादी'], ['family', 'परिवार'], ['market', 'हाट'],
];
export const STATIONS = [
  ['Agra', 'आगरा'], ['Kota', 'कोटा'], ['Surat', 'सूरत'], ['Patna', 'पटना'], ['Jaipur', 'जयपुर'], ['Mumbai', 'मुंबई'], ['Bhopal', 'भोपाल'], ['Indore', 'इंदौर'], ['Nagpur', 'नागपुर'], ['Kanpur', 'कानपुर'],
  ['Lucknow', 'लखनऊ'], ['Amritsar', 'अमृतसर'], ['Varanasi', 'वाराणसी'], ['Jodhpur', 'जोधपुर'], ['Udaipur', 'उदयपुर'], ['Ajmer', 'अजमेर'], ['Gwalior', 'ग्वालियर'], ['Jhansi', 'झाँसी'], ['Ranchi', 'राँची'], ['Raipur', 'रायपुर'],
  ['Howrah', 'हावड़ा'], ['Guwahati', 'गुवाहाटी'], ['Chennai', 'चेन्नई'], ['Madurai', 'मदुरै'], ['Mysuru', 'मैसूरु'], ['Hyderabad', 'हैदराबाद'], ['Pune', 'पुणे'], ['Nashik', 'नासिक'], ['Vadodara', 'वडोदरा'], ['Dehradun', 'देहरादून'],
  ['Haridwar', 'हरिद्वार'], ['Ayodhya', 'अयोध्या'], ['Mathura', 'मथुरा'], ['Ujjain', 'उज्जैन'], ['Jabalpur', 'जबलपुर'], ['Bikaner', 'बीकानेर'], ['Shimla', 'शिमला'], ['Gaya', 'गया'], ['Puri', 'पुरी'], ['Kochi', 'कोच्चि'],
];
export function draw(list, avoid = []) {
  const choices = list.filter((item) => !avoid.includes(item));
  return choices[Math.floor(Math.random() * choices.length)];
}
