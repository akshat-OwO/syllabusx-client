"use client";

import Link from "next/link";
import { useFeedback } from "@/hooks/use-feedback";
import { FeedbackSchema, TFeedbackSchema } from "@/lib/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import axios, { AxiosError } from "axios";
import { MessageSquare, UploadCloud } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "./ui/form";
import { Input } from "./ui/input";
import { ScrollArea } from "./ui/scroll-area";
import { Textarea } from "./ui/textarea";

const FeedbackForm = ({}) => {
    const feedback = useFeedback();

    const form = useForm<TFeedbackSchema>({
        resolver: zodResolver(FeedbackSchema),
    });

    const onSubmit = async (values: TFeedbackSchema) => {
        toast.promise(axios.post("/api/send", { values }), {
            loading: "Submitting...",
            success: () => {
                form.reset();
                feedback.onClose();
                return "Form submitted!";
            },
            error: (error) => {
                if (error instanceof AxiosError) {
                    return error.response?.data.error;
                }
                return "Something went wrong! Please Try again later.";
            },
        });
    };

    return (
        <>
            <Form {...form}>
                <ScrollArea className="h-[70vh] pb-2 md:h-fit md:pb-0">
                    <form
                        onSubmit={form.handleSubmit(onSubmit)}
                        className="grid grid-cols-1 gap-5 px-1 md:grid-cols-3"
                    >
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="Shourya"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        The title of your autobiography.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="mail@example.com"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        We use this address to confirm your
                                        submission.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="college"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>College / Institution</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="BVCOE" />
                                    </FormControl>
                                    <FormDescription>
                                        The academic HQ you call home.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="course"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Course</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="B.Tech"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Your academic journey&apos;s chosen
                                        path.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="semester"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Semester</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="3" />
                                    </FormControl>
                                    <FormDescription>
                                        Your academic chapter number.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="branch"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Branch</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="ECE" />
                                    </FormControl>
                                    <FormDescription>
                                        Your academic superhero identity.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="query"
                            render={({ field }) => (
                                <FormItem className="col-span-full">
                                    <FormLabel>Query</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            minRows={2}
                                            maxRows={5}
                                            {...field}
                                            placeholder="Very bad project 2/10 should not exist"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Spill the academic tea or drop some
                                        wisdom!
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Alert className="col-span-full">
                            <UploadCloud className="h-4 w-4" />
                            <AlertTitle>Want to share study notes?</AlertTitle>
                            <AlertDescription>
                                <Link
                                    href="/contact-us#contribute"
                                    className="underline"
                                    onClick={feedback.onClose}
                                >
                                    See contribution options
                                </Link>{" "}
                                on the contact page.
                            </AlertDescription>
                        </Alert>
                    </form>
                </ScrollArea>
            </Form>
            <Button
                className="w-full"
                onClick={() => form.handleSubmit(onSubmit)()}
            >
                Submit
            </Button>
        </>
    );
};

export function FeedbackFormTrigger() {
    const feedback = useFeedback();

    return (
        <Button className="gap-2" onClick={feedback.onOpen}>
            Give us feedback <MessageSquare className="h-4 w-4" />
        </Button>
    );
}

export default FeedbackForm;
