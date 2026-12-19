
import { ImageOff, Package } from 'lucide-react'

import { handleProductImageError, productImageRef } from '@/lib/image'

interface ProductImageProps {
  productName: string
  imageUrl: string | null
}

export default function ProductImage({
  productName,
  imageUrl,
}: ProductImageProps) {
  return (
    <div className="relative flex min-h-[300px] items-center justify-center overflow-hidden bg-white pl-5 pr-2 py-8 sm:min-h-[390px] sm:pl-7 sm:pr-0">

      {imageUrl ? (
        <img
          src={imageUrl}
          alt={productName}
          onError={handleProductImageError}
          ref={productImageRef}
          className="relative z-10 w-full max-w-[460px] max-h-[350px] translate-x-2 object-contain sm:max-h-[430px] sm:max-w-[480px] sm:translate-x-4"
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="flex h-36 w-36 items-center justify-center rounded-full bg-[#F3F4F6] text-[#555B63]">
            <Package aria-hidden="true" size={64} strokeWidth={1.2} />
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-[#7B818A]">
            <ImageOff size={14} />
            Gambar produk belum tersedia
          </div>
        </div>
      )}
    </div>
  )
}
