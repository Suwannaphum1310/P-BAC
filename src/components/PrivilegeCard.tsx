interface PrivilegeCardProps {
  icon: string;
  title: string;
  description: string;
}

const PrivilegeCard = ({ icon, title, description }: PrivilegeCardProps) => {
  return (
    <div className="flex items-start gap-4 py-4">
      <div className="w-10 h-10 rounded-lg bg-secondary/15 flex items-center justify-center flex-shrink-0">
        <i className={`${icon} text-secondary text-base`} />
      </div>
      <div>
        <h4 className="font-semibold text-sm text-primary-foreground mb-0.5">{title}</h4>
        <p className="text-xs text-primary-foreground/70 leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

export default PrivilegeCard;
