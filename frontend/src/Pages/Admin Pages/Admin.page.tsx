import { useState, Fragment, type JSX } from 'react'
import { useNavigate, useLocation, Outlet } from "react-router"
import { Box, CircleGauge, Copyright, ListTree, UsersRound, ShieldUser, Toolbox } from "lucide-react";

const AdminPage = () => {

  const navigate = useNavigate()
  const location = useLocation()
  const [title, setTitle] = useState<JSX.Element>(<></>)
  interface SidebarContent {
    title: string,
    icon: JSX.Element,
    path: string,
    split: boolean
  }

  const SIDEBAR_CONTENT: Record<string, SidebarContent> = {
    "dashboard": {
      "title": "Dashboard",
      "icon": <CircleGauge className="my-1.5 inline-block size-5" />,
      "path": "/admin",
      "split": true
    },
    "categories": {
      "title": "Manage Categories",
      "icon": <ListTree className="my-1.5 inline-block size-5" />,
      "path": "/admin/manage-categories",
      "split": false
    },
    "brands": {
      "title": "Manage Brands",
      "icon": <Copyright className="my-1.5 inline-block size-5" />,
      "path": "/admin/manage-brands",
      "split": false
    },
    "products": {
      "title": "Manage Products",
      "icon": <Box className="my-1.5 inline-block size-5" />,
      "path": "/admin/manage-products",
      "split": true
    },
    "clients": {
      "title": "Manage Clients",
      "icon": <UsersRound className="my-1.5 inline-block size-5" />,
      "path": "/admin/",
      "split": false
    },
    "team": {
      "title": "Manage Team",
      "icon": <ShieldUser className="my-1.5 inline-block size-5" />,
      "path": "/admin/",
      "split": true
    },
    "services": {
      "title": "Manage Services",
      "icon": <Toolbox className="my-1.5 inline-block size-5" />,
      "path": "/admin/",
      "split": false
    }
  }


  return (
    <div className="drawer lg:drawer-open">
      <input id="my-drawer-4" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content">
        {/* Navbar */}
        <nav className="navbar w-full bg-base-300">
          <label htmlFor="my-drawer-4" aria-label="open sidebar" className="btn btn-square btn-ghost">
            {/* Sidebar toggle icon */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="my-1.5 inline-block size-4"><path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"></path><path d="M9 4v16"></path><path d="M14 10l2 2l-2 2"></path></svg>
          </label>
          <div className="px-4">{location.pathname === "/admin" ? "Dashboard" : title}</div>
        </nav>
        {/* Page content here */}
        <Outlet context={[title, setTitle]} />
      </div>
      <div className="drawer-side is-drawer-close:overflow-visible">
        <label htmlFor="my-drawer-4" aria-label="close sidebar" className="drawer-overlay"></label>
        <div className="flex min-h-full flex-col items-start bg-base-200 is-drawer-close:w-14 is-drawer-open:w-64">
          {/* Sidebar content here */}
          <ul className="menu w-full grow">
            {/* List item */}
            {Object.keys(SIDEBAR_CONTENT).map((key) => {
              return (
                <Fragment key={key}>
                  <li>
                    <button className="is-drawer-close:tooltip is-drawer-close:tooltip-right" data-tip={SIDEBAR_CONTENT[key].title} onClick={() => { navigate(SIDEBAR_CONTENT[key].path) }}>
                      {SIDEBAR_CONTENT[key].icon}
                      <span className="is-drawer-close:hidden">{SIDEBAR_CONTENT[key].title}</span>
                    </button>
                  </li>
                  {SIDEBAR_CONTENT[key].split && <hr />}
                </Fragment>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )

}

export default AdminPage