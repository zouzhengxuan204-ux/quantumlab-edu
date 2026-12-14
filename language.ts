export const lang = ["en", "zh-CN", "ms"].indexOf(
  localStorage.getItem("language") || "en",
);
export function tr(en: string, zh: string, ms: string) {
  return [en, zh, ms][lang] || en;
}
document.documentElement.lang = ["en", "zh-CN", "ms"][lang] || "en";
export const titles = tr(
  "",
  "标量|向量|复数|复共轭|矩阵|矩阵乘法|单位矩阵|酉矩阵|内积|张量积|概率|归一化|狄拉克符号|左矢与右矢|全局相位|相对相位",
  "Skalar|Vektor|Nombor kompleks|Konjugat kompleks|Matriks|Pendaraban matriks|Matriks identiti|Matriks uniter|Hasil darab dalam|Hasil darab tensor|Kebarangkalian|Penormalan|Notasi Dirac|Bra dan ket|Fasa global|Fasa relatif",
).split("|");
export const copy = tr(
  "",
  "各分量乘以同一标量。|a=3 时第二个分量是多少？|向量的分量决定方向与长度。|(3,4) 的长度是多少？|实部和虚部的平方和就是模方。|1+i 的模方是多少？|共轭会反转虚部符号。|2+3i 的共轭虚部是多少？|先读行再读列，从 1 开始。|第 2 行第 1 列是什么？|逐项相乘，再把结果相加。|(1,2) 和 (3,4) 的点积是多少？|单位矩阵保持向量不变。|I(4,5)ᵀ 的第一项是多少？|酉矩阵的伴随可逆转操作，因此保持长度。|H 作用于零态后范数平方是多少？|先取第一个向量的共轭。|零态和一态的内积是多少？|每个分量与另一个向量的所有分量配对。|基态 10 的十进制索引是多少？|振幅的模方给出概率。|振幅为 −0.5 时概率是多少？|各分量除以长度。|归一化后第一项是多少？|右矢标记基向量。|01 的最右位是多少？|左矢是右矢的共轭转置。|一态与自身的内积是多少？|共同相位不改变测量概率。|负零态测得 0 的概率是多少？|H 混合振幅，Z 改变相对符号。|从零态依次施加 H、Z、H，必然得到哪个值？",
  "Darab semua komponen dengan skalar yang sama.|Komponen kedua apabila a=3?|Komponen menentukan arah dan panjang.|Panjang (3,4)?|Jumlah kuasa dua bahagian nyata dan khayalan memberi modulus kuasa dua.|Modulus kuasa dua bagi 1+i?|Konjugat menukar tanda bahagian khayalan.|Pekali khayalan konjugat 2+3i?|Baca baris dahulu, kemudian lajur bermula dari 1.|Baris 2 lajur 1?|Darabkan pasangan dan jumlahkan.|Hasil darab titik (1,2) dan (3,4)?|Identiti mengekalkan vektor.|Komponen pertama I(4,5)ᵀ?|Adjoin menyongsangkan operasi dan mengekalkan panjang.|Norma kuasa dua selepas H pada keadaan sifar?|Konjugatkan vektor pertama dahulu.|Pertindihan sifar dan satu?|Padankan setiap komponen dengan semua komponen lain.|Indeks perpuluhan bagi 10 binari?|Kuasa dua modulus amplitud memberi kebarangkalian.|Kebarangkalian bagi amplitud −0.5?|Bahagikan dengan panjang vektor.|Komponen pertama selepas penormalan?|Ket menandakan vektor asas.|Bit paling kanan bagi 01?|Bra ialah transpos konjugat ket.|Pertindihan keadaan satu dengan dirinya?|Fasa bersama mengekalkan kebarangkalian.|Kebarangkalian sifar bagi −|0⟩?|H mencampur amplitud dan Z mengubah tanda relatif.|H, Z, H pada sifar memberikan nilai apa?".replace(
    "−|0⟩",
    "−ket 0",
  ),
).split("|");
