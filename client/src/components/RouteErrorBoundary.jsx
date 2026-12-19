import { Component } from 'react';
import { getInfo, useApi } from '../api.js';
import NotFound from './NotFound.jsx';

function ErrorFallback() {
  const { data: info } = useApi(getInfo);

  return (
    <NotFound
      message="Sorry, something unexpected happened. Please reload the page or return home."
      onReload={() => window.location.reload()}
      pageTitle="Something went wrong | Trinity Chapel"
      phone={info?.phone}
      showContact={false}
      showPopularPages={false}
      showSuggestions={false}
      title="Something went wrong"
    />
  );
}

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    return this.state.hasError ? <ErrorFallback /> : this.props.children;
  }
}
