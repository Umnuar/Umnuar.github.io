import { t } from './theme.js';
import { SITE, play } from './sound.js';
import { dayNumber } from './calendar.js';

// Mỗi ngày một từ Xơ Đăng, chép từ dữ liệu của Từ Điển Xơ Đăng: [tiếng Việt, tiếng Anh, tiếng Xơ Đăng, mã giọng đọc].
const WORDS = [
	['Núi', 'mountain', 'Ngo', '1PBtKxPfoNB3DehveREyjlxGQgtFtoSuT'],
	['Sông', 'river', 'Kroáng', '1NLp5AXAYQt4RMkIVtRw5GcHhrAcufT3i'],
	['Suối', 'stream', 'Têa kuề', '1iiOLCJRSvMaKK3EF_qfK8q_h8lyH32pO'],
	['Thác nước', 'waterfall', 'Síu têa', '1ccwKFBQo0IQ0Aqs0o6PaqzP7B-nPAf5E'],
	['Thung lũng', 'valley', 'Nua', '1DcS0v8Zx5DzDbeASkfTeAPBJluJraZvZ'],
	['Già làng', 'village elder', 'Kra pơlê', '1kL4qGd3umlXpvAyDj8Bnmk1eH_eh2pFi'],
	['Nhà', 'house', 'Hngêi', '1raUfN0CewaGXr0GTORjCblECdbcSc6M-'],
	['Lửa', 'fire', 'On', '1GVPrMv9eHasmLfcGyReJIppMxU-WFDg9'],
	['Giếng nước', 'well', 'Têakloh', '1CHkqOYM-BK3yyhEsa8-s8WN3RxD5ZZD6'],
	['Biển', 'sea', 'Têa kơxĩ', '1TYzBwOZ9vbQ0Pmn_38WFBvlg98zuA69i'],
	['Biển xanh', 'blue sea', 'Têa dreh', '1oo9vDFZ9lRw5BFB9Xu-_dror2FV-NVnh'],
	['Hòn đảo', 'island', 'Chúan', '1cDSvHkh7jb60ziLnhGbKYnVPIevkGVGx'],
	['Hang động', 'cave', 'Kiap', '1GHIhxmsLQmVcBAdR28euRC3ny2e6U_Cq'],
	['Núi cao', 'high mountain', 'Ngo xón', '1Rlm9Ia2tu9WmO00G0xdKcAX8E_AypZBe'],
	['Cỏ', 'grass', 'Nha', '1nZfAR0CKTo8WU4W3N02H0ooq7LtpaHeF'],
	['Cây tre', 'bamboo', 'Loă kolá', '1Di3x0bQiBvbgTPzbym-24sgV29w5vevN'],
	['Cây thông', 'pine tree', 'Loáng hơnoh', '1gkuxN3ch_aQdUikD4wwsbDyXrDEnXb_G'],
	['Bông hoa', 'flower', 'Reă', '1p299ilPbcR-G7Xh_QjYmbSNwGxo329j9'],
	['Chim', 'bird', 'Chêm', '1lb-FwrSo0AbMzqfT53G1wBDB0l_wgfrA'],
	['Con voi', 'elephant', 'Kuê̆ rui', '1mE7yNGjt9454kmtHjcycnuyrwPEGOCIx'],
	['Con mèo', 'cat', 'Kuê̆ miu', '1vFL112mnSg3npB2l6pb8F8NegTRXY4qK'],
	['Con trâu', 'water buffalo', 'Kuê̆ kơpô', '1Frke5d1Q8MkxguY2IcpHC7ng_Wfi18Ov'],
	['Con rùa', 'turtle', 'Kuê̆ kôa', '1nAnw3ugOu8TULz2BW310367TrX6J68Wy'],
	['Con thỏ', 'rabbit', 'Kuê̆ kơpái', '1igoM_jkV3dS9mZNTOWlYBpIT8tJ9__2y'],
	['Con khỉ', 'monkey', 'Kuê̆ to', '1joZLlmR56_tM-81IjVMaR0cre_lfjxBI'],
	['Con cá', 'fish', 'Kuê̆ Ká', '1Q3AET2oVHkIRybxLXwoGW_eYCeRU1pzK'],
	['Con hổ', 'tiger', 'Kuê̆ klá', '1G2uSzepbAPzh8Hdhpo_SB3aT0X3LPLwB'],
	['Con ngựa', 'horse', 'Kuê̆ xei', '1gyvXTbetepXQ7Gma2M8zcjRWaQ0_iQp-'],
	['Cơm', 'cooked rice', 'hme', '1VqHGx1jEoUx48XzHa8fzzRSYzBm75lbm'],
	['Bánh tét', 'sticky rice cake', 'nhén kôe', '1dYBx0thjnVMWbhzT21SJy6psHzAjCFOj'],
	['Ăn cơm', 'to have a meal', 'Ka hme', '1SSEmYan9807CD2rUePjs7rOUKqRmYxYO'],
	['Uống nước', 'to drink water', 'Âu têa', '1XbDDuKnswKTFCRKenrjtWX0c0iDGFww0'],
	['Gùi', 'back basket', 'Chea', '18B2m9jjNlUr-Zu--Zl0MiEyaGWRrPneM'],
	['Cồng chiêng', 'gongs', 'chĕng', '1ypfDJtdULPprX_4luwhpiO0F6TG5gUDr'],
	['Bố', 'father', 'Pa', '1pwc9ekEEbhttVq8wHTs0nHptCOayJpSk'],
	['Bà', 'grandmother', 'Ja', '1PLP_tMAExFata6VbYYQFb2A8sipLoxLr'],
	['Ông', 'grandfather', 'Pôa', '1vn21bsjZ7IGbMChPTCjzzU7cfzqNcGEh'],
	['Chị', 'older sister', 'Na', '1kKiojE2ixTfqjWTHMpVhTsdybZ2k9VQD'],
	['Em', 'younger sibling', 'O', '1t8Q5gIrnNpF1nWyXlbP41waVls8p0E6W'],
	['Anh em', 'brothers and sisters', 'Ngoh o', '1QTr4se19GDyu-FpeALikKocay6W8Rx3e'],
	['Bạn', 'friend', 'Chiĕ', '1ToM_Rydc4ZHpj3j0eFTbnLfnribZEFW4'],
	['Gia đình', 'family', 'On véang', '1BJH-cElVNFCHcXWKhdKufxypj65n-uP7'],
	['Người', 'person', 'Mơngế', '1Qz4MxJKVAmgdkIslLlafYCjHpYfoGOCD'],
	['Cảm ơn', 'thank you', 'Mơnê', '1Z97HroP6_KLBMjazrPdgkJq2g-vQKbvS'],
	['Vui', 'happy', 'Xốk', '1cPud8lvVb2Nt9O4nmxCeFG8ci_y9RTEU'],
	['Cười', 'to laugh', 'Tó', '1C0jG5FchJ_A0EJ4YU1I1vTR5BhbPcsbK'],
	['Hạnh phúc', 'happiness', 'Phiu hơniap', '1LR0Ww8YiwkItjja7kRYz2X2ed79zrf3m'],
	['Bình yên', 'peaceful', 'Hơniap', '1r1QtjABxm5HZe9evSsGJ8uzkrzYh4fa7'],
	['Ước mơ', 'dream', 'Pốu', '1f-YuDLgvXaKcg-GpUwDsnm-HyET5oRJZ'],
	['Siêng năng', 'hard-working', 'Kơhna', '13_F0iq2uY0QOhwRIemyKSX9nYzBKk9m4'],
	['Hôm nay', 'today', 'Hai Kố', '1Xh5ga5J4vSNkoFZyD_PtBx8XFGdbcie2'],
	['Sáng sớm', 'early morning', 'Kơso máng', '1hTNMmMkzYSkr_mnvZNzaNf6CI9iWM6zt'],
	['Buổi tối', 'evening', 'Pa kơmáng', '1_ZdQZHHpzaRgrT8mF62A2BUznrQuLM_4'],
	['Mùa xuân', 'spring', 'Rơnó hơdró', '1zzWmqT10ltota67LfNQWsUO11MN9rY8S'],
	['Mùa đông', 'winter', 'Rơnó tơngé', '19FSdIF0R8QmX8hD2K_FkMWT-WujxcMcp'],
	['Mùa khô', 'dry season', 'Rơnó mơdráng', '1lwonEZ_U3AtivhZxD-JPbeEGo2vXZDem'],
	['Thích', 'to like', 'Hêng', '1g0294ElFY-bWWLugGiyY0KyvPY06w2G9'],
	['Học tập', 'to study', 'Mơhriam', '12hxEYHxi-K3z99euyaYfZry3F5YHBzm2'],
	['Viết', 'to write', 'Cheh', '12AIMeJkvedZ_eFFGfoDkV1EIsMyP9DV4'],
	['Lắng nghe', 'to listen', 'Hmang', '1jqEr7DwpQfVTOw614x7M4C5wGJ_o1JmJ'],
	['Tiếng trống', 'drumbeat', 'Rơka chut', '1fMBm5Ew4uAaHJYTIUhuaIe2cugdUaT0S'],
	['Niềm vui', 'joy', 'Tuề xốk', '1d0IajnAFHZRQBbTiVZfUGF2gSkoiQzoz'],
	['Tình bạn', 'friendship', 'Pú hma', '1EnRyY593COOrRDcSagD29L6FBHzrZknl'],
	['Giúp đỡ', 'to help', 'Veă', '1a6J6ubbpuflk4y6eLkENA9cIdtbaY_8o'],
	['Màu trắng', 'white', 'Bông', '1OEHZHuWY19wLxvSGPVvxz1Ua5GcuCIR_'],
	['Cửa sổ', 'window', 'Pếa kuề', '1ETD4bVD9cOrQ5c0FB5Iw8-EvQhrCbXSp'],
	['Con đường', 'road', 'Troáng', '13SrtD0rgeMfChSU8ntm0uP85PPesXVll'],
	['Bến nước', 'riverside landing', 'Tíu têa', '1AUunE3K852YVAjY1MRzvjtXhVBfFcGnA']
];
// Bước nhảy không chia hết cho độ dài danh sách nên đi hết 68 từ rồi mới lặp lại, không theo thứ tự liền nhau.
const STRIDE = 29;
const [vietnamese, meaning, word, voice] = WORDS[(dayNumber * STRIDE) % WORDS.length];

export function showDaily(lead) {
	const box = document.createElement('div');
	box.className = 'daily';
	box.innerHTML = '<p class="soft daily-label"></p><div class="daily-row"><button type="button" class="glass pill"><svg class="icon" aria-hidden="true"><use href="#icon-sound" /></svg><b lang="sed"></b><span class="soft"></span></button></div>';
	box.querySelector('.daily-label').textContent = t('Từ Xơ Đăng hôm nay', 'Xơ Đăng word of the day');
	const button = box.querySelector('button');
	button.querySelector('b').textContent = word;
	button.querySelector('span').textContent = t(vietnamese.toLowerCase(), meaning);
	button.setAttribute('aria-label', t(`Nghe từ Xơ Đăng hôm nay: ${word}, nghĩa là ${vietnamese.toLowerCase()}`, `Listen to the Xơ Đăng word of the day: ${word}, meaning ${meaning}`));
	button.addEventListener('click', () => play(`${SITE}/xodang/audio/${voice}.webm`, button));
	(lead.parentNode.querySelector(':scope > .actions') ?? lead).after(box);
	return box.querySelector('.daily-row');
}
