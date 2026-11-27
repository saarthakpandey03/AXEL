import React from 'react'
import AuthLayout from '../components/auth/AuthLayout'
import SignInForm from '../components/auth/SignInForm'

const SignIn = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] dark:bg-[#181716] dark:text-[#F5F3EF]">
      <div className="absolute top-10 left-12 z-20 hidden lg:flex lg:flex-col">
        <h1 className="text-4xl font-black tracking-tight text-[#1C1917] dark:text-[#F5F3EF]">
          AXEL
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#78716C] dark:text-[#9E9790]">
          Your AI Workspace
        </p>
      </div>
      <AuthLayout reverse>
        <SignInForm />
      </AuthLayout>
    </div>
  )
}

export default SignIn
