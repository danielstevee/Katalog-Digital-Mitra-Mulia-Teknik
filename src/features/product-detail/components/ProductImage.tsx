import { ImageOff, Package } from 'lucide-react'

interface ProductImageProps {
  productId: number
  productName: string
}

const PRODUCT_IMAGES: Record<number, string> = {
  17: '/images/products/prefilter-afterfilter-ecoair.png',
}

export default function ProductImage({
  productId,
  productName,
}: ProductImageProps) {
  const imageUrl = PRODUCT_IMAGES[productId]

  return (
    <div className="relative flex min-h-[300px] items-center justify-center overflow-hidden bg-white px-5 py-8 sm:min-h-[390px]">
      <div className="pointer-events-none absolute inset-8 rounded-full bg-[radial-gradient(circle,rgba(1,66,188,0.07),transparent_68%)]" />
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={productName}
          className="relative z-10 max-h-[350px] w-full max-w-[400px] object-contain sm:max-h-[430px]"
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="flex h-36 w-36 items-center justify-center rounded-full bg-[#F2F6FF] text-[#0142BC]">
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
