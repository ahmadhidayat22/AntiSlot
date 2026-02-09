import { AuthLayout, RegisterForm } from "@/components/auth";

export default function Register() {
    return (
        <AuthLayout
            title="Create an account"
            subtitle="Start protecting your content with AI"
        >
            <RegisterForm />
        </AuthLayout>
    );
}
