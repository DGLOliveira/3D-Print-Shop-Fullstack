import { useState, useEffect } from "react"
import { Outlet, useLocation } from "react-router"
import Navbar from "./Components/Navbar.component.tsx"
import Footer from "./Components/Footer.component.tsx"


import { useBrandsStore } from './stores/useBrands.store.tsx'
import { useCategoriesStore } from './stores/useCategories.store.tsx'
import { useProductsStore } from "./stores/useProducts.store.tsx"

function App() {
  const location = useLocation()

  const [showFooter, setShowFooter] = useState(true)

  useEffect(() => {
    useBrandsStore.getState().fetchBrands()
    useCategoriesStore.getState().fetchCategories()
    useProductsStore.getState().fetchAllModels()
  }, [])

  useEffect(()=>{
    if(location.pathname.length > 5 && location.pathname.slice(1,6) === "admin"){
      setShowFooter(false)
    }else{
      setShowFooter(true)
    }
  },[location])

  return (
    <>
      <Navbar />
      <Outlet />
      {showFooter && <Footer />}
    </>
  )
}

export default App
