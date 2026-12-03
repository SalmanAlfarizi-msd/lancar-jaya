import { orderWhatsAppNumber } from "../../../packages/domain/whatsapp";

const previews = [
  { category: "Ukuran & fungsi", title: "Pas untuk ruang di rumah.", quote: "Lemarinya bisa disesuaikan dengan ukuran ruangan, jadi ruang yang tersedia terasa lebih berguna." },
  { category: "Proses pemesanan", title: "Dibicarakan sampai sesuai.", quote: "Bisa menjelaskan model, warna, dan kebutuhan sejak awal membantu saya membayangkan hasil yang diinginkan." },
  { category: "Detail pengerjaan", title: "Detail kecil, berarti banyak.", quote: "Pembagian rak dan tempat penyimpanan disesuaikan dengan barang yang digunakan sehari-hari." },
];

export default function Testimonials() {
  const contact = `https://wa.me/${orderWhatsAppNumber}?text=${encodeURIComponent("Halo Lancar Jaya, saya ingin membagikan pengalaman setelah memesan furnitur. Berikut ulasan saya: ")}`;
  return <section className="testimonials section" aria-labelledby="testimonials-title">
    <div className="testimonials-heading">
      <div><span className="eyebrow">TESTIMONI PELANGGAN</span><h2 id="testimonials-title">Setiap rumah,<br /><em>punya cerita.</em></h2></div>
      <div className="testimonials-intro"><p>Pengalaman Anda menjadi bagian dari perjalanan Lancar Jaya.</p><span className="testimonials-preview">Pratinjau · contoh ulasan</span><small>Ulasan berikut adalah contoh tampilan, bukan testimoni pelanggan asli.</small></div>
    </div>
    <div className="testimonials-grid">
      {previews.map((review, index) => <article className="testimonial-card" key={review.category}>
        <div className="testimonial-meta"><span>{review.category}</span><span>0{index + 1}</span></div>
        <span className="testimonial-quote" aria-hidden="true">“</span>
        <h3>{review.title}</h3><blockquote>{review.quote}</blockquote>
        <div className="testimonial-author"><span aria-hidden="true">LJ</span><div><strong>Contoh testimoni</strong><small>Menunggu ulasan pelanggan asli</small></div></div>
      </article>)}
    </div>
    <div className="testimonials-bottom"><p>Sudah memiliki furnitur Lancar Jaya?<br /><span>Ceritakan pengalaman Anda kepada kami.</span></p><a className="button outline" href={contact} target="_blank" rel="noopener noreferrer">Bagikan pengalaman via WhatsApp</a></div>
  </section>;
}
