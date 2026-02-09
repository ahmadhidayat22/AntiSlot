import { AuthLayout, LoginForm } from "@/components/auth";

export default function Login() {
    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Sign in to your AntiSlot account"
        >
            <LoginForm />
        </AuthLayout>
    );
}
