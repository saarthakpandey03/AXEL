const WelcomeScreen = () => {
    return (
        <div className="flex w-full flex-col items-center justify-center py-6 text-center">
            <h1 className="max-w-xl px-4 text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F3EF] sm:text-4xl lg:text-5xl">
                What’s on your mind?
            </h1>
            <p className="mt-3 px-4 text-base text-[#78716C] dark:text-[#9E9790] sm:text-lg">
                Ask AXEL anything about your documents, code or websites.
            </p>
        </div>
    );
};

export default WelcomeScreen;
