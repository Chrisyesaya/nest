import { useContext } from 'react'
import { NavLink } from 'react-router'
import { StoreContext } from '../store'
import { Icon } from './Icon'

/** Membuka Pengaturan dari kanan atas. Tidak tampil sebelum datanya terbuka. */
export function ProfileLink() {
  const store = useContext(StoreContext)
  if (!store) return null
  const { user } = store
  return (
    <NavLink
      to="/pengaturan"
      aria-label="Pengaturan"
      className="-my-2 -mr-1 flex size-touch shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface/15 hover:bg-surface/25"
    >
      {user?.photoUrl ? (
        <img src={user.photoUrl} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        <Icon className="size-1/2" path="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0" />
      )}
    </NavLink>
  )
}
