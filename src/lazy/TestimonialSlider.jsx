// Testimonials carousel. Swiper is loaded on its own, only on pages that show testimonials.
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'

export default function TestimonialSlider({ items, renderCard }) {
  return (
    <Swiper
      modules={[Autoplay, Pagination]}
      spaceBetween={24}
      slidesPerView={1}
      breakpoints={{
        640: { slidesPerView: 2 },
        1024: { slidesPerView: 3 },
      }}
      autoplay={{ delay: 4500, disableOnInteraction: false }}
      pagination={{ clickable: true }}
      loop={items.length > 3}
      key={items.map((t) => t.id ?? t.name).join('|')}
    >
      {items.map((item, i) => <SwiperSlide key={item.id ?? i}>{renderCard(item)}</SwiperSlide>)}
    </Swiper>
  )
}
