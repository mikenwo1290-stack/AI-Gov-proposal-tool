import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  FileText, 
  Upload, 
  Settings, 
  Plus, 
  Database, 
  FileDown,
  Brain,
  Download
} from 'lucide-react'

export default function Home() {
  const features = [
    {
      title: 'Create New Proposal',
      description: 'Multi-step wizard to create AI-powered proposals',
      icon: Plus,
      href: '/new',
      color: 'bg-blue-500'
    },
    {
      title: 'Upload Documents',
      description: 'Upload and ingest past proposals for knowledge base',
      icon: Upload,
      href: '/upload',
      color: 'bg-green-500'
    },
    {
      title: 'Manage Templates',
      description: 'Upload DOCX templates and detect placeholders',
      icon: FileDown,
      href: '/templates',
      color: 'bg-purple-500'
    },
    {
      title: 'Instruction Sets',
      description: 'Manage AI instruction sets and guardrails',
      icon: Settings,
      href: '/instructions',
      color: 'bg-orange-500'
    }
  ]

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
            AI-Powered Government Proposal Tool
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Streamline your government proposal process with AI assistance. 
            Create compelling proposals, manage templates, and leverage your knowledge base.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <Link key={feature.href} href={feature.href}>
                <Card className="h-full hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer group">
                  <CardHeader className="text-center">
                    <div className={`w-16 h-16 ${feature.color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                    <CardDescription className="text-sm">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-center">
                    <Button variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      Get Started
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <Card>
            <CardContent className="text-center py-8">
              <Database className="h-12 w-12 text-blue-500 mx-auto mb-4" />
              <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">1,247</div>
              <div className="text-gray-600 dark:text-gray-300">Documents Ingested</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="text-center py-8">
              <FileText className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">23</div>
              <div className="text-gray-600 dark:text-gray-300">Templates Available</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="text-center py-8">
              <Brain className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">156</div>
              <div className="text-gray-600 dark:text-gray-300">Proposals Generated</div>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Ready to Create Your Next Proposal?
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
            Start with our AI-powered wizard to create compelling government proposals
          </p>
          <Link href="/new">
            <Button size="lg" className="text-lg px-8 py-4">
              <Plus className="h-6 w-6 mr-2" />
              Create New Proposal
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
