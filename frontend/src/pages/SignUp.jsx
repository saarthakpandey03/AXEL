import AuthLayout from '../components/auth/AuthLayout'
import SignUpForm from '../components/auth/SignUpForm'
import BrandLogo from '../components/BrandLogo'

const SignUp = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] dark:bg-[#181716] dark:text-[#F5F3EF]">
      <div className="absolute top-8 left-10 z-20 hidden items-center gap-3 lg:flex">
        <BrandLogo variant="full" className="h-20 w-20 shrink-0" />
        <p className="text-sm font-medium text-[#78716C] dark:text-[#9E9790]">Your AI Workspace</p>
      </div>
      <AuthLayout>
        <SignUpForm />
      </AuthLayout>
    </div>
  )
}

export default SignUp
