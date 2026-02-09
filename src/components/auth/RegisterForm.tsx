import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Mail, Lock, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { GoogleButton } from "./GoogleButton.tsx";
import { cn } from "@/lib/utils";
import { authApi, removeToken } from "@/lib/api";

const registerSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
    terms: z.boolean().refine((val) => val === true, {
        message: "You must accept the terms and conditions",
    }),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

function getPasswordStrength(password: string): { score: number; label: string } {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const labels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
    return { score, label: labels[Math.min(score, 4)] };
}

export function RegisterForm() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            terms: false,
        },
    });

    const password = watch("password", "");
    const strength = getPasswordStrength(password);

    const onSubmit = async (data: RegisterFormData) => {
        setIsLoading(true);

        // await new Promise((resolve) => setTimeout(resolve, 1500));

        console.log("Register:", data);
        try {
            const response = await authApi.register(data.name, data.email, data.password, data.confirmPassword);
            console.log("Register Response:", response);
            // setToken(response.token);
            
            toast.success("Account created!", {
                description: "Welcome to AntiSlot. Let's get started!",
            });
            setIsLoading(false);
            navigate("/login");

        } catch (error: any) {
            toast.error("Registration failed", {
                description: error.message || "Something went wrong. Please try again.",
            });
            setIsLoading(false);
            return;
        }




    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Name Field */}
            <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium text-foreground">
                    Full Name
                </Label>
                <div className="relative gradient-border rounded-lg">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        id="name"
                        type="text"
                        placeholder="John Doe"
                        className="pl-10 bg-dark-gray border-dark-gray-light focus:border-transparent h-11"
                        {...register("name")}
                    />
                </div>
                {errors.name && (
                    <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-sm text-red-400"
                    >
                        {errors.name.message}
                    </motion.p>
                )}
            </div>

            {/* Email Field */}
            <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-foreground">
                    Email
                </Label>
                <div className="relative gradient-border rounded-lg">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        className="pl-10 bg-dark-gray border-dark-gray-light focus:border-transparent h-11"
                        {...register("email")}
                    />
                </div>
                {errors.email && (
                    <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-sm text-red-400"
                    >
                        {errors.email.message}
                    </motion.p>
                )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
                    Password
                </Label>
                <div className="relative gradient-border rounded-lg">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="pl-10 pr-10 bg-dark-gray border-dark-gray-light focus:border-transparent h-11"
                        {...register("password")}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                </div>

                {/* Password Strength Indicator */}
                {password && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-1"
                    >
                        <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        "h-1 flex-1 rounded-full transition-colors",
                                        i < strength.score
                                            ? strength.score <= 2
                                                ? "bg-red-400"
                                                : strength.score <= 3
                                                    ? "bg-amber-400"
                                                    : "bg-emerald-400"
                                            : "bg-dark-gray-light"
                                    )}
                                />
                            ))}
                        </div>
                        <p className={cn(
                            "text-xs",
                            strength.score <= 2 ? "text-red-400" :
                                strength.score <= 3 ? "text-amber-400" : "text-emerald-400"
                        )}>
                            {strength.label}
                        </p>
                    </motion.div>
                )}

                {errors.password && (
                    <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-sm text-red-400"
                    >
                        {errors.password.message}
                    </motion.p>
                )}
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                    Confirm Password
                </Label>
                <div className="relative gradient-border rounded-lg">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="pl-10 pr-10 bg-dark-gray border-dark-gray-light focus:border-transparent h-11"
                        {...register("confirmPassword")}
                    />
                    <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                </div>
                {errors.confirmPassword && (
                    <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-sm text-red-400"
                    >
                        {errors.confirmPassword.message}
                    </motion.p>
                )}
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-start gap-2">
                <Checkbox
                    id="terms"
                    onCheckedChange={(checked) => setValue("terms", checked === true)}
                    className="mt-0.5 data-[state=checked]:bg-cyber-blue data-[state=checked]:border-cyber-blue"
                />
                <label htmlFor="terms" className="text-sm text-muted-foreground leading-tight">
                    I agree to the{" "}
                    <Link to="/terms" className="text-cyber-blue hover:underline">
                        Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" className="text-cyber-blue hover:underline">
                        Privacy Policy
                    </Link>
                </label>
            </div>
            {errors.terms && (
                <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-400 -mt-2"
                >
                    {errors.terms.message}
                </motion.p>
            )}

            {/* Submit Button */}
            <Button
                type="submit"
                className="w-full h-11 btn-cyber text-base"
                disabled={isLoading}
            >
                {isLoading ? (
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full"
                    />
                ) : (
                    "Create Account"
                )}
            </Button>

            {/* Divider */}
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-dark-gray-light" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                    </span>
                </div>
            </div>

            {/* Google Sign Up */}
            <GoogleButton label="Sign up with Google" />

            {/* Login Link */}
            <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="text-cyber-blue hover:underline font-medium">
                    Sign in
                </Link>
            </p>
        </form>
    );
}
