import ParticleBlob from "../landing/ParticleBlob";

const AuthBranding = ({
  title = "Build Your AI Workspace",
  description = "Chat with PDFs, GitHub repositories, websites, images, YouTube videos and folders in one calm, intelligent workspace.",
}) => {
  return (
    <div className="relative flex h-screen w-full items-center justify-center overflow-hidden">
      {/* Blob */}

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="h-[900px] w-[900px]">
          <ParticleBlob />
        </div>
      </div>

      {/* Content */}

      <div className="absolute bottom-16 left-12 z-20 max-w-md">
        <h2 className="text-4xl font-black leading-tight text-[#1C1917] dark:text-[#F5F3EF]">
          {title}
        </h2>

        <p className="mt-4 text-base leading-relaxed text-[#78716C] dark:text-[#9E9790]">
          {description}
        </p>
      </div>
    </div>
  );
};

export default AuthBranding;
