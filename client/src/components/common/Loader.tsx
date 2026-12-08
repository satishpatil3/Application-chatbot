import { LoaderCircle } from 'lucide-react'

interface LoaderProps {
  message?: string
}

const Loader = ({ message = 'Loading...' }: LoaderProps) => {
  return (
    <div className="flex items-center justify-center gap-2 p-6">
      <LoaderCircle size={20} className="animate-spin" />
      <span className="text-sm text-gray-500">{message}</span>
    </div>
  )
}

export default Loader;